"""Keep one verified BayTown release. Never remove a tree or trust paths from a manifest."""
import hashlib
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import xml.etree.ElementTree as ET
from contextlib import contextmanager
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, BadZipFile

from pack_world import ROOT

VERSION = re.compile(r"(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})", re.ASCII)
APK = "BayTown-debug.apk"
WINDOWS = "BayTown-Windows-x64.zip"
REQUIRED = {
    WINDOWS: {"Windows/BayTown.exe", "Windows/BayTown.deps.json", "Windows/world/index.html"},
    APK: {"classes.dex", "AndroidManifest.xml", "assets/index.html"},
    "BayTown-Agent-Harness.zip": {"server/harness.cjs", "server/mcp.cjs"},
    "BayTown-Community-Server.zip": {"server/plaza.cjs", "server/harness.cjs"},
}


def number(version):
    if not VERSION.fullmatch(version):
        raise ValueError(f"Invalid release version {version!r}")
    return tuple(map(int, version.split(".")))


def native_version(root):
    version = ET.parse(root / "clients/windows/BayTown.csproj").findtext(".//Version")
    number(version)
    android = ET.parse(root / "clients/android/AndroidManifest.xml").getroot()
    if android.get("{http://schemas.android.com/apk/res/android}versionName") != version:
        raise ValueError("Android and Windows source versions differ")
    return version


def regular(path, directory=False):
    try:
        s = path.lstat()
        if getattr(s, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
            return False
        if directory:
            return stat.S_ISDIR(s.st_mode) and path.resolve(strict=True) == path
        return stat.S_ISREG(s.st_mode) and s.st_nlink == 1 and path.resolve(strict=True) == path
    except (OSError, RuntimeError):
        return False


def digest(path):
    with path.open("rb") as f:
        sha = hashlib.sha256()
        for part in iter(lambda: f.read(1024 * 1024), b""):
            sha.update(part)
        return sha.hexdigest()


@contextmanager
def build_lock(build):
    if not regular(build, True):
        raise ValueError(f"Invalid build directory {build}")
    lock = build / ".bay-package.lock"
    with lock.open("x") as handle:
        handle.write(str(os.getpid()))
    try:
        yield
    finally:
        lock.unlink()


def verify_file(file, version):
    if not regular(file):
        raise ValueError(f"Not a regular package {file}")
    with ZipFile(file) as archive:
        if (not REQUIRED[file.name].issubset(archive.namelist()) or
                len(set(archive.namelist())) != len(archive.namelist()) or archive.testzip()):
            raise ValueError(f"Incomplete package {file}")
        if file.name == WINDOWS:
            deps = json.loads(archive.read("Windows/BayTown.deps.json"))
            if "BayTown/" + version not in deps["libraries"]:
                raise ValueError("Rebuild the Windows client for " + version)
        if file.name == APK:
            manifest = archive.read("AndroidManifest.xml")
            if (version.encode("utf-16le") + b"\0\0" not in manifest and
                    version.encode("ascii") + b"\0" not in manifest):
                raise ValueError("Rebuild the Android client for " + version)


def releases(build):
    for parent in (build, build / "releases"):
        if regular(parent, True):
            for folder in parent.iterdir():
                if VERSION.fullmatch(folder.name) and regular(folder, True):
                    yield folder


def untracked(root, name):
    # Files in these generated areas should never be tracked. Fail closed outside a checkout.
    result = subprocess.run(["git", "--no-optional-locks", "-C", str(root),
                             "ls-files", "-z", "--", name], capture_output=True)
    return result.returncode == 0 and not result.stdout


def png(file):
    if not regular(file) or file.suffix.lower() != ".png":
        return False
    with file.open("rb") as f:
        return f.read(8) == b"\x89PNG\r\n\x1a\n"


def image_files(root, group):
    # Only direct native screenshots, or the selected DS check and its numbered film frames.
    build = root / "build"
    if group == "build":
        folder = build
    elif re.fullmatch(r"build/[A-Za-z0-9][A-Za-z0-9_.-]*", group):
        folder = build / group.split("/")[1]
        if folder.name.lower() in {"world", "windows", "android", "art", "assets", "saves", "releases"}:
            return
    elif (root.name == "src" and re.fullmatch(r"DS-[A-Za-z0-9_-]+/check", group)
          and not (root.parent / group.split("/")[0] / ".git").exists()):
        folder = root.parent / group
        if not regular(folder, True):
            return
        for sub in folder.iterdir():
            if (regular(sub, True) and re.fullmatch(r"[A-Za-z0-9_-]+", sub.name)
                    and sub.name.lower() not in {"art", "assets", "world", "saves", "originals"}):
                for frame in sub.glob("*.png"):
                    if re.fullmatch(r"\d{3,7}\.png", frame.name) and png(frame):
                        yield frame
        for file in folder.glob("*.png"):
            if png(file):
                yield file
        return
    else:
        return
    if regular(folder, True):
        for file in folder.glob("bay-*.png"):
            if png(file):
                yield file


def drop(file):
    try:
        if regular(file):
            file.unlink()
            return True
    except OSError as error:
        print(f"Retained {file}: {error}", file=sys.stderr)
    return False


def empty(folder):
    try:
        if regular(folder, True):
            folder.rmdir()  # Empty only.
    except OSError:
        pass


def checks(root, version, register=(), *, prune=False):
    """Register now, retire unchanged captures only after a later release verifies."""
    build = root / "build"
    index = build / ".bay-test-images.json"
    if os.path.lexists(index) and not regular(index):
        raise ValueError("Invalid test index")
    entries = json.loads(index.read_text(encoding="utf8")) if index.exists() else {}
    removed = 0
    current = number(version)
    groups = set(register)
    if prune:
        # Existing convention, e.g. player-2120-final. Full versions are preferred.
        groups.add("build")
        tag = f"{current[1]}{current[2]}"
        for d in build.iterdir():
            if (regular(d, True) and re.fullmatch(r"[a-zA-Z0-9_-]+-(?:" + tag +
                    r"|" + re.escape(version) + r")(?:-final|[ab])?", d.name)):
                groups.add("build/" + d.name)
    for group in sorted(set(entries) | groups):
        if not isinstance(group, str):
            raise ValueError("Invalid test group")
        prior = entries.get(group, {})
        kept = {}
        for f in image_files(root, group):
            key = f.relative_to(root.parent if group.startswith("DS-") else root).as_posix()
            old = prior.get(key)
            if not old and group not in groups:
                continue
            s = f.stat()
            fingerprint = [s.st_size, s.st_mtime_ns, digest(f)]
            if old and old[1:] == fingerprint and number(old[0]) < current and prune:
                if f.stat().st_mtime_ns == s.st_mtime_ns and drop(f):
                    removed += 1
                    if f.parent.name != "check" and group.startswith("DS-"):
                        empty(f.parent)
                    continue
                kept[key] = old
            elif group in groups and (not old or number(old[0]) <= current):
                kept[key] = [version, *fingerprint]
            elif old and old[1:] == fingerprint:
                kept[key] = old
        if kept:
            entries[group] = kept
        else:
            entries.pop(group, None)
    # Explicitly versioned QA output is also safe if tests finish after packaging.
    qa = build / "checks"
    if prune and regular(qa, True):
        for folder in qa.iterdir():
            if regular(folder, True) and VERSION.fullmatch(folder.name) and number(folder.name) < current:
                for f in list(folder.glob("bay-*.png")):
                    if png(f) and drop(f):
                        removed += 1
                frames = folder / "frames"
                if regular(frames, True):
                    for f in frames.glob("*.png"):
                        if re.fullmatch(r"\d{3,7}\.png", f.name) and png(f) and drop(f):
                            removed += 1
                    empty(frames)
                empty(folder)
    with NamedTemporaryFile("w", dir=build, encoding="utf8", delete=False) as tmp:
        json.dump(entries, tmp, ensure_ascii=False, sort_keys=True)
    Path(tmp.name).replace(index)
    print(f"BayTown {version}: {removed} old test images removed, {sum(map(len, entries.values()))} registered")


def retire(root, version):
    build = root / "build"
    current = number(version)
    folders = list(releases(build))
    if any(number(f.name) > current for f in folders) or not untracked(root, "build"):
        print("Skipping cleanup: newer version or tracked build files", file=sys.stderr)
        return
    count = 0
    for folder in folders:
        if number(folder.name) >= current:
            continue
        # A source snapshot or an unrelated file in a release directory must survive.
        for name in REQUIRED:
            file = folder / name
            if not regular(file):
                continue
            try:
                verify_file(file, folder.name)
            except (OSError, BadZipFile, ValueError, KeyError, RuntimeError):
                print("Retained unrecognized archive", file, file=sys.stderr)
                continue
            count += drop(file)
        empty(folder)
    print(f"BayTown {version}: {count} old packages removed")
    checks(root, version, prune=True)


def publish(root, tmp, version):
    """Commit the four artifacts as a set, then retire lower versions."""
    number(version)
    build = root / "build"
    if tmp.parent != build or not regular(tmp, True) or not regular(build / APK):
        raise ValueError("Unsafe packaging inputs")
    destination = build / version
    if any(number(f.name) > number(version) for f in releases(build)):
        raise ValueError("A newer local release exists")
    if not untracked(root, "build"):
        raise ValueError("Expected an ignored build directory in the source checkout")
    candidate = tmp / version
    candidate.mkdir()
    for name in REQUIRED:
        if name == APK:
            shutil.copyfile(build / name, candidate / name)
        else:
            (tmp / name).replace(candidate / name)
        verify_file(candidate / name, version)
    expected = {name: digest(candidate / name) for name in REQUIRED}
    destination.mkdir(exist_ok=True)
    if not regular(destination, True):
        raise ValueError("Unsafe release directory")
    # Keep the original flat filenames for scripts and the player guide.
    pairs = [(candidate / n, destination / n) for n in REQUIRED]
    for name in REQUIRED:
        if name != APK:
            shutil.copyfile(candidate / name, tmp / name)
            pairs.append((tmp / name, build / name))
    rollback = []
    try:
        for source, target in pairs:
            backup = None
            if os.path.lexists(target):
                if not regular(target):
                    raise ValueError(f"Unsafe destination {target}")
                if target.parent == destination:
                    verify_file(target, version)
                if digest(target) == expected[target.name]:
                    continue
                backup = tmp / ("previous-" + str(len(rollback)))
                shutil.copyfile(target, backup)
            source.replace(target)
            rollback.append((target, backup))
        for name, value in expected.items():
            if digest(destination / name) != value or digest(build / name) != value:
                raise ValueError(f"Published package mismatch: {name}")
    except BaseException:
        for target, backup in reversed(rollback):
            if backup is None:
                target.unlink()
            else:
                backup.replace(target)
        empty(destination)
        raise
    print("Verified", destination)
    retire(root, version)


if __name__ == "__main__":
    import argparse
    cli = argparse.ArgumentParser(description="Record generated test PNGs without pruning")
    cli.add_argument("--record", nargs="+", required=True, metavar="GROUP")
    args = cli.parse_args()
    with build_lock(ROOT / "build"):
        checks(ROOT, native_version(ROOT), args.record)
