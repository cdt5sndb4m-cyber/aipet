"""Assemble exactly the same offline resources for WebView2, WKWebView and Android."""
import argparse
import json
import re
import textwrap
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def package(dest):
    source = ROOT / "World"
    assets = ROOT / "Assets.xcassets"
    dest = Path(dest)
    dest.mkdir(parents=True, exist_ok=True)
    for name in ("index.html", "world.css", "scenery.js", "harbor.css", "room-art.js", "streets.css", "live.css", "catalog.js", "addresses.js", "city.js",
                 "fixtures.js", "supply.js", "routes.js", "transit.js", "transit-view.js", "supper.js", "groceries.js", "market.js", "market.css", "daily.js", "venue.js", "venue.css", "week.js", "presence.js", "archive.js", "agents.js", "sketches.js", "time.js", "district.js", "commons.js", "promenade.js", "faces.js", "motion.js", "motion.css", "social.js",
                 "creator.js", "plaza.js", "engine.js", "session.js", "neighborhood.js", "streets.js", "explore.js", "ui.js"):
        shutil.copyfile(source / name, dest / name)
    homes = json.loads((ROOT / "AIPet/TownMapBay.json").read_bytes())["homes"]
    pins = {row["id"]: [row["x"], row["y"]] for row in homes}
    if len(homes) != len(pins):
        raise ValueError("Duplicate resident ID")
    personas = (ROOT / "Shared/Personas.swift").read_text(encoding="utf-8")
    voices = {key: textwrap.dedent(body).strip() for key, body in re.findall(
        r'case "(\w+)":\s*return """(.*?)"""', personas, flags=re.S)}
    if pins.keys() != voices.keys():
        raise ValueError("Character personas and home IDs do not match")
    (dest / "homes.js").write_text("globalThis.BayHomes = " + json.dumps(pins) +
        ";\nglobalThis.BayVoices = " + json.dumps(voices,ensure_ascii=False),encoding="utf-8")
    for character in pins:
        for pose in ("idle", "px_head", "px", "px_walk", "px_sleep", "px_eat"):
            if character == "doubao" and pose == "px_walk":
                continue
            key = character + "_" + pose
            shutil.copyfile(assets / (key + ".imageset") / (key + ".png"), dest / (key + ".png"))
    shutil.copyfile(assets / "town_map.imageset/town_map.jpg", dest / "bay.jpg")
    print(f"BayTown · {len(pins)} residents · {dest}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("dest", nargs="?", default=ROOT / "build/world")
    package(parser.parse_args().dest)
