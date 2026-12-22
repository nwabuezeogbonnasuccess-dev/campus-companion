# Copies the campus part of the OpenFreeMap base map (roads, land, labels) and the letters used
# for labels into public/basemap, so the app serves them itself and does not depend on
# OpenFreeMap being up. The data is OpenStreetMap's, in the OpenMapTiles layout: both credits
# stay on the map. Run again to bring in newer roads: python scripts/pull-basemap.py
import gzip, json, math, os, urllib.request

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "basemap")
HOST = "https://tiles.openfreemap.org"
# The same box as ESUT_BOUNDS in lib/map-style.ts, plus one tile all round for the tilted view.
WEST, SOUTH, EAST, NORTH = 7.505, 6.285, 7.57, 6.325
ZOOMS = range(10, 15)  # the map opens at 14 and up; 14 is the last level OpenFreeMap makes
FONTS = ["Noto Sans Regular", "Noto Sans Bold"]
RANGES = ["0-255", "256-511", "8192-8447"]  # English letters, accented letters, dashes and quotes


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "campus-map-basemap-copy", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data


def tiles_at(z):
    n = 2 ** z
    col = lambda lng: int((lng + 180) / 360 * n)
    row = lambda lat: int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return [(x, y) for x in range(col(WEST) - 1, col(EAST) + 2) for y in range(row(NORTH) - 1, row(SOUTH) + 2)]


index = json.loads(get(f"{HOST}/planet"))
pattern = index["tiles"][0]
count = size = 0
for z in ZOOMS:
    for x, y in tiles_at(z):
        data = get(pattern.format(z=z, x=x, y=y))
        path = os.path.join(ROOT, str(z), str(x), f"{y}.pbf")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, "wb").write(data)
        count += 1; size += len(data)
for font in FONTS:
    for r in RANGES:
        data = get(f"{HOST}/fonts/{urllib.parse.quote(font)}/{r}.pbf")
        path = os.path.join(ROOT, "fonts", font, f"{r}.pbf")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, "wb").write(data)
        size += len(data)
version = pattern.split("/planet/")[1].split("/")[0]
json.dump({"from": pattern, "version": version, "tiles": count}, open(os.path.join(ROOT, "source.json"), "w"), indent=1)
print(f"{count} map tiles and {len(FONTS) * len(RANGES)} letter files, {size / 1e6:.1f} MB, version {version}")
