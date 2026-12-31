"""Check the shared offline bundle and the iOS launch assets without Xcode."""
import json
import plistlib
import re
import struct

from pack_world import ROOT, resources, packed_name


def png_size(path):
    with path.open("rb") as image:
        header = image.read(24)
    if not header.startswith(b"\x89PNG\r\n\x1a\n") or header[12:16] != b"IHDR":
        raise ValueError(f"Invalid PNG: {path}")
    return struct.unpack(">II", header[16:24])


def check():
    files = resources()
    names = set()
    for path in files:
        if not path.is_file() or not path.stat().st_size:
            raise ValueError(f"Missing or empty resource: {path}")
        name = packed_name(path)
        if name in names:
            raise ValueError(f"Duplicate resource: {name}")
        names.add(name)
        if path.suffix == ".png":
            png_size(path)

    # Android's WebView serves files from a flat virtual origin.
    activity = (ROOT / "clients/android/MainActivity.java").read_text(encoding="utf-8")
    pattern = re.search(r'file\.matches\(("[^"]+")\)', activity)
    if not pattern:
        raise ValueError("Cannot locate Android asset allowlist")
    allowed = re.compile(json.loads(pattern[1]))
    blocked = sorted(name for name in names if not allowed.fullmatch(name))
    if blocked:
        raise ValueError(f"Blocked by Android WebView: {blocked}")

    ios = ROOT / "clients/ios"
    plist = plistlib.loads((ios / "Info.plist").read_bytes())
    if plist["CFBundleDisplayName"] != "海湾生活":
        raise ValueError("Unexpected iOS app name")
    icons = ios / "Assets.xcassets/AppIcon.appiconset"
    manifest = json.loads((icons / "Contents.json").read_bytes())
    if not manifest.get("images"):
        raise ValueError("Missing iOS app icon")
    for icon in manifest["images"]:
        path = icons / icon["filename"]
        if png_size(path) != (1024, 1024):
            raise ValueError(f"Unexpected icon dimensions: {path}")
    print(f"BayTown: {len(files)} shared resources and iOS assets OK")


if __name__ == "__main__":
    check()
