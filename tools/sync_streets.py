"""Generate a portable address directory from the original Swift town."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / "Shared/AddressBook.swift").read_text(encoding="utf-8").split("static let lines:")[0]
streets = {}
for road in source.split("TownRoad(")[1:]:
    key, name, block, note = re.search(
        r'id: "(\w+)", name: "([^"]+)", block: "([^"]+)",\s+note: "([^"]+)"', road).groups()
    spots = []
    for number, title, kind, detail, who, building, floor, door in re.findall(
            r'RoadSpot\(number: (\d+), name: "([^"]*)", kind: \.(\w+),\s+detail: "([^"]*)", '
            r'characterID: (nil|"\w+"),\s+building: "([^"]+)", floor: (\d+), door: "([^"]+)"\)', road):
        spots.append(dict(number=int(number), title=title, kind=kind, detail=detail,
                          resident=None if who == "nil" else who.strip('"'),
                          building=building, floor=int(floor), door=door))
    if not spots or road.count("RoadSpot(") != len(spots):
        raise ValueError(f"Address parsing failed: {key}")
    streets[key] = dict(name=name, block=block, note=note, spots=spots)
if len(streets) != 9:
    raise ValueError("Missing street data")
js = "globalThis.BayAddresses = " + json.dumps(streets, ensure_ascii=False, indent=2) + "\n"
path = ROOT / "World/addresses.js"
if "--check" in sys.argv:
    if path.read_text(encoding="utf-8") != js:
        raise ValueError("Run python tools/sync_streets.py after changing Swift addresses")
else:
    path.write_text(js, encoding="utf-8")
print(len(streets), "streets,", sum(len(v["spots"]) for v in streets.values()), "addresses")
