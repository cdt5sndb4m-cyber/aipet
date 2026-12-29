"""Build the same flat offline bundle for WebView2, WKWebView and Android."""
import argparse
import shutil
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "World"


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
    files.extend(sorted((WORLD / "art").glob("*.png")))
    # The foyer uses the exact same unoccluded forward painting as the
    # walk generator. Keep just one source of truth for its shoulder pins.
    files.append(ROOT / "tools/shen/poses/bodice.png")
    for character in ("chengxi", "tangli", "wandeng", "yuanbao", "wenxin"):
        files.append(WORLD / "portraits" / (character + "_idle.png"))
    files.append(WORLD / "portraits" / "look-hair.png")
    files.extend(sorted((WORLD / "portraits").glob("folk-*.png")))
    files.extend(sorted((WORLD / "portraits").glob("wear-*.png")))
    files.extend(sorted((WORLD / "portraits").glob("scene-*.png")))
    return files


def package(dest):
    dest = Path(dest)
    dest.mkdir(parents=True, exist_ok=True)
    files = resources()
    for source in files:
        shutil.copyfile(source, dest / source.name)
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
