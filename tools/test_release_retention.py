"""Run with python -B tools/test_release_retention.py. All files are synthetic."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

import release_retention as retention


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name).resolve() / "src"
        self.build = self.root / "build"
        self.build.mkdir(parents=True)
        self.clean = patch.object(retention, "untracked", return_value=True)
        self.clean.start()
        self.addCleanup(self.clean.stop)

    def photo(self, folder, name="bay-atlas.png"):
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / name
        path.write_bytes(b"\x89PNG\r\n\x1a\nfixture")
        return path

    def pack(self, v, *, broken=False):
        with tempfile.TemporaryDirectory(dir=self.build) as temp:
            for name, entries in retention.REQUIRED.items():
                path = (self.build if name == retention.APK else Path(temp)) / name
                with ZipFile(path, "w") as z:
                    for entry in entries:
                        data = b"x"
                        if entry.endswith(".deps.json"):
                            data = json.dumps({"libraries": {"BayTown/" + v: {}}})
                        if entry == "AndroidManifest.xml":
                            data = v.encode("utf-16le") + b"\0\0"
                        if broken and entry == "server/plaza.cjs":
                            continue
                        z.writestr(entry, data)
            retention.publish(self.root, Path(temp), v)

    def test_only_older_verified_outputs(self):
        old = self.photo(self.build / "checks/0.21.9")
        raw = self.photo(old.parent, "painting.png")
        now = self.photo(self.build / "checks/0.21.10")
        frame = self.photo(old.parent / "frames", "001.png")
        ds = self.root.parent / "DS-first/check"
        captured = self.photo(ds, "grid.png")
        changed = self.photo(ds, "other.png")
        film = self.photo(ds / "studio", "001.png")
        art = self.photo(ds / "art", "002.png")
        self.pack("0.21.9")
        retention.checks(self.root, "0.21.9", ["DS-first/check"])
        changed.write_bytes(changed.read_bytes() + b"edit")
        protected = self.build / "0.21.9/save.json"
        protected.write_text("keep")
        self.pack("0.21.10")
        self.pack("0.21.10")
        for f in (old, captured, frame, film, self.build / "0.21.9" / retention.APK):
            self.assertFalse(f.exists(), f)
        for f in (now, raw, changed, art, protected, self.build / "0.21.10" / retention.APK):
            self.assertTrue(f.exists(), f)

    def test_invalid_or_older_release_cannot_prune(self):
        self.pack("1.0.10")
        shot = self.photo(self.build / "checks/1.0.10")
        for v in ("1.0.11", "1.0.9"):
            with self.assertRaises(ValueError):
                self.pack(v, broken=(v == "1.0.11"))
            self.assertTrue(shot.exists())
            self.assertTrue((self.build / "1.0.10" / retention.WINDOWS).is_file())
        with self.assertRaises(ValueError):
            self.pack("../fail")

    def test_busy_tracked_and_foreign_files(self):
        self.pack("1.2.3")
        with retention.build_lock(self.build), self.assertRaises(FileExistsError):
            with retention.build_lock(self.build):
                self.fail()
        with patch.object(retention, "untracked", return_value=False), self.assertRaises(ValueError):
            self.pack("1.2.4")
        stray = self.build / "1.2.3" / retention.WINDOWS
        stray.write_bytes(b"unrecognized")
        self.pack("1.2.4")
        self.assertEqual(stray.read_bytes(), b"unrecognized")


if __name__ == "__main__":
    unittest.main()
