"""Check the shared offline bundle and the iOS launch assets without Xcode."""
import json
import plistlib
import re
import struct

from pack_world import CAST, ENSEMBLE, MASTERS, ROOT, resources, packed_name


def png_size(path):
    with path.open("rb") as image:
        header = image.read(24)
    if not header.startswith(b"\x89PNG\r\n\x1a\n") or header[12:16] != b"IHDR":
        raise ValueError(f"Invalid PNG: {path}")
    return struct.unpack(">II", header[16:24])


def check():
    files = resources()
    names = set()
    # These PNGs are addressed by pixel coordinates in the puppet rigs.
    # Validate the actual selected plate, including old square art kept for
    # Claude and Qwen. A correct filename alone won't catch a swapped atlas.
    square, tall = (1254, 1254), (1024, 1536)
    rgba = {f"{key}_angles.png": tall for key in CAST}
    rgba.update({f"{key}_idle.png": square if key in ("gpt", "claude", "qwen") else tall
                 for key in CAST})
    rgba.update({"cast_eyes.png": (3320, 16 * 144), "cast_lips.png": (384, 16 * 80),
                 "cast_tiles.png": (768, 576),
                 "wear-sisters.png": square, "wear-curls.png": square})
    sizes = {**rgba, "scene-folio-sisters.png": (1536, 1024), "scene-phone.png": tall}
    sizes.update({f"scene-group-{key}.png": (1536, 1024)
                  for key in ("fans", "moon", "run", "ink")})
    sizes.update({f"scene-finder-{key}.png": (1536, 1024)
                  for key in ("pier", "plaza", "books", "cafe")})
    sizes.update({f"scene-outing-{key}.png": (1536, 1024)
                  for key in ("moon", "thread", "tide", "shell", "pace", "ink",
                              "soup", "cloud", "bell", "crust", "clock")})
    sheets = ["bay", "terrace", "keepsakes", "moon", "wharf", "harbor"]
    sheets.extend(f"life{i}" for i in range(8))
    sheets.extend(f"card-{place}" for place in ("pier", "plaza", "books", "cafe"))
    sizes.update({f"scene-moments-{key}.png": (1536, 1024) for key in sheets})
    for path in files:
        if not path.is_file() or not path.stat().st_size:
            raise ValueError(f"Missing or empty resource: {path}")
        name = packed_name(path)
        if name in names:
            raise ValueError(f"Duplicate resource: {name}")
        names.add(name)
        if path.suffix == ".png":
            size = png_size(path)
            if name in sizes and size != sizes[name]:
                raise ValueError(f"Unexpected plate size {size} for {path}, expected {sizes[name]}")
            if name in rgba:
                with path.open("rb") as image:
                    image.seek(24)
                    if image.read(2) != bytes((8, 6)):
                        raise ValueError(f"Expected an 8-bit RGBA plate: {path}")
            if name in MASTERS and path.parent != ENSEMBLE:
                raise ValueError(f"Obsolete source selected: {path}")
    if missing := sizes.keys() - names:
        raise ValueError(f"Missing plates: {sorted(missing)}")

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
