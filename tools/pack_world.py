"""Build the same flat offline bundle for WebView2, WKWebView and Android."""
import argparse
import base64
import shutil
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "World"
PAINTINGS = WORLD / "paintings"
# Portrait sources are retained alongside the pixel sprites as design
# references. Only the current painting is shipped under each runtime name.
ENSEMBLE = WORLD / "ensemble"
CAST = ("gpt", "yuanbao", "wenxin", "gemini", "claude", "qwen", "grok",
        "kimi", "glm", "doubao", "qianqian", "wenwen")
MASTERS = {f"{name}_idle.png" for name in CAST if name not in ("claude", "qwen")}
SHEN = ROOT / "tools/shen"
POSES = SHEN / "poses"
# Mirror close-ups reuse the atlas exporter's rig. Keep scripts and source
# paintings out of the game startup path, including on file: origins.
LENS = ("render", "layers", "front", "rear", "gait", "profile", "sleeves",
        "greeting", "costume", "angles", "eyes", "lens")
VIEWS = ("profile", "forward", "turnright", "midturn", "back", "rearturn",
         "frontturn", "sideturn", "quarterback", "homeward", "salute")


class Resources(HTMLParser):
    """The page defines the scripts and styles shipped to all clients."""

    def __init__(self):
        super().__init__()
        self.files = ["index.html"]

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "script":
            name = values["src"]
        elif tag == "link" and values.get("rel") == "stylesheet":
            name = values["href"]
        else:
            return
        if Path(name).name != name or Path(name).suffix not in (".js", ".css"):
            raise ValueError(f"Expected a local script or stylesheet: {name}")
        self.files.append(name)


def resources():
    page = Resources()
    page.feed((WORLD / "index.html").read_text(encoding="utf-8"))
    page.close()
    files = [WORLD / name for name in page.files]
    files.extend(p for p in sorted((WORLD / "art").glob("*.png")) if p.name not in MASTERS)
    files.extend(ENSEMBLE / name for name in sorted(MASTERS))
    files.extend(ENSEMBLE / f"{name}_angles.png" for name in CAST)
    # The foyer uses the exact same unoccluded forward painting as the
    # walk generator. Keep just one source of truth for its shoulder pins.
    files.append(POSES / "bodice.png")
    files.append(SHEN / "lens.js")
    files.extend(POSES / f"{name}.png" for name in VIEWS)
    for character in ("chengxi", "tangli", "wandeng"):
        files.append(WORLD / "portraits" / (character + "_idle.png"))
    files.append(WORLD / "portraits" / "look-hair.png")
    files.extend(sorted((WORLD / "portraits").glob("folk-*.png")))
    files.extend(sorted((WORLD / "portraits").glob("wear-*.png")))
    files.extend(sorted((WORLD / "portraits").glob("scene-*.png")))
    files.extend(sorted(PAINTINGS.glob("scene-*.png")))
    return files


def packed_name(path):
    if path == SHEN / "lens.js":
        return "shen-lens.js"
    if path.parent == POSES and path.stem in VIEWS:
        return f"shen-view-{path.stem}.js"
    return path.with_suffix(".js").name if path.parent == PAINTINGS else path.name


def lens_view(path):
    # WebGL cannot upload a PNG read from a sibling file: URL in the
    # offline studio. The front view also needs the uncovered shirt.
    names = ["forward", "bodice"] if path.stem == "forward" else [path.stem]
    pieces = []
    for name in names:
        src = base64.b64encode((POSES / f"{name}.png").read_bytes())
        pieces.append(name.encode("ascii") + b':"data:image/png;base64,' + src + b'"')
    return b'BayWalkDetail.accept("' + path.stem.encode("ascii") + b'",{' + b','.join(pieces) + b'})\n'


def package(dest):
    dest = Path(dest)
    dest.mkdir(parents=True, exist_ok=True)
    files = resources()
    for source in files:
        output = dest / packed_name(source)
        if source == SHEN / "lens.js":
            scripts = [(SHEN / (name + ".js")).read_bytes() for name in LENS]
            output.write_bytes(b'(()=>{\n"use strict"\n' + b'\n'.join(scripts) + b'\n})();\n')
        elif source.parent == POSES and source.stem in VIEWS:
            output.write_bytes(lens_view(source))
        elif source.parent == PAINTINGS:
            # WKWebView and local previews load file: URLs. Drawing a sibling
            # file directly taints the canvas, blocking album and room prints.
            # Ship one self-contained resource per atlas, without a second PNG.
            name = source.stem.removeprefix("scene-")
            data = base64.b64encode(source.read_bytes())
            output.write_bytes(b'BayLandscape.accept("' + name.encode("ascii") +
                               b'","data:image/png;base64,' + data + b'")\n')
        else:
            shutil.copyfile(source, output)
    # Only clean up obsolete outputs in our own build directory.
    if dest.resolve() == (ROOT / "build/world").resolve():
        for obsolete in ("bay.jpg", "homes.js", "look-courier.png", "look-botanist.png",
                         "look-navigator.png", "look-host.png"):
            (dest / obsolete).unlink(missing_ok=True)
    print(f"BayTown: {len(files)} files -> {dest}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("dest", nargs="?", default=ROOT / "build/world")
    package(parser.parse_args().dest)
