# Writes public/data/campus-trees.json: ONLY trees and tall grass seen in the founder's videos
# of 21 Dec 2026. Each tree was placed by eye from the frame named beside it, against the
# OpenStreetMap paths and building outlines (drawn as a plain plan with a metre grid). No
# satellite picture is used, so a tree can be up to about 10 m from where it really stands.
# Positions: metres east and north of 7.539, 6.3052. Run from the project folder:
#   python scripts/nature/video_trees.py
import json, math, random

KINDS = ["mango", "broad", "umbrella", "feathery", "eucalyptus", "palm", "pawpaw", "banana", "hedge", "grass"]
LNG0, LAT0 = 7.539, 6.3052
ML = 111320 * math.cos(math.radians(LAT0)); MA = 110574

# east, north, kind, height m, crown radius m, where it is seen
TREES = [
    # VID_20261221_114032: the Hall B shortcut
    (-60, 430, "umbrella", 9, 6, "114032 0:08 flat-topped tree at the FANS junction roadside"),
    (-45, 410, "mango", 10, 6, "114032 0:16 big shade tree with a bench, by the track"),
    (-35, 378, "umbrella", 8, 6, "114032 0:32-0:40 spreading tree by the FANS wing, cars parked under it"),
    (-60, 360, "broad", 9, 5, "114032 0:48 left of the track"),
    (-30, 320, "broad", 9, 5, "114032 0:48-0:64 east of the track, north of Hall A"),
    (-12, 306, "broad", 8, 4.5, "114032 0:56-0:64 north-east corner of Hall A"),
    (5, 262, "feathery", 8, 3.5, "114032 1:20 slender tree by the path behind Hall A"),
    (-10, 270, "feathery", 7, 3, "114032 1:20"),
    (30, 258, "feathery", 8, 3.5, "114032 1:28"),
    (62, 238, "broad", 10, 5, "114032 2:08-2:16 right of the path to the annex"),
    (40, 222, "broad", 9, 4.5, "114032 2:16"),
    (64, 212, "mango", 9, 5.5, "114032 2:40 dark leafy tree over the tall grass"),
    (63, 52, "mango", 11, 6.5, "114032 5:04 big tree where the bush path starts"),
    (72, 44, "broad", 9, 5, "114032 5:12"),
    (35, 55, "palm", 9, 3.2, "114032 5:04 palms left of the path"),
    (30, 48, "palm", 8, 3.2, "114032 5:04"),
    (52, 18, "broad", 10, 6, "114032 5:52 big tree over the path by the two water towers"),
    (25, -8, "feathery", 8, 3.5, "114032 6:16 tree ahead on the way into Hall B"),
    # VID_20261221_124831: FANS field, seen from the road on its south side
    (-32, 434, "umbrella", 8, 5, "124831 0:02-0:10 spreading tree on the field edge, cars parked by it"),
    (-8, 435, "umbrella", 7, 4.5, "124831 0:12-0:16 second spreading tree along the roadside"),
    (18, 434, "feathery", 7, 3.5, "124831 0:20 slimmer tree further along the field edge"),
    # VID_20261221_121824: the grass field between the Alumni Centre and Access Bank (24 Dec)
    (-318, -25, "feathery", 5, 2, "121824 0:12-0:16 young slender tree on the field, beside a pole"),
    (-324, -46, "broad", 7, 4.5, "121824 0:28-0:32 spreading tree beside the black tank on its steel tower"),
    # VID_20261221_115156: GST forecourt (24 Dec)
    (-168, -40, "feathery", 6, 2.5, "115156 0:18-0:24 thin tree in the octagonal planter on the paved forecourt"),
]

# Stretches of footpath lined with tall dry grass in the videos: (west, south, east, north) boxes.
GRASS = [
    ((38, 195, 72, 256), "114032 2:08-2:40 path from Hall A to the Environmental annex"),
    ((5, -20, 62, 58), "114032 5:20-6:24 bush path from Environmental Sciences to Hall B"),
]

paths = json.load(open("public/data/campus-paths.json"))
local = lambda p: ((p[0] - LNG0) * ML, (p[1] - LAT0) * MA)
rng = random.Random(21)
rows = []
for e, n, kind, h, r, _ in TREES:
    rows.append([round(e * 10), round(n * 10), KINDS.index(kind), round(h * 10), round(r * 10), rng.randrange(360)])
for (w, s, e, n), _ in GRASS:
    for a, b, k, *_ in paths["links"]:
        if paths["kinds"][k] != "footpath":
            continue
        (ax, ay), (bx, by) = local(paths["points"][a]), local(paths["points"][b])
        if not any(w <= x <= e and s <= y <= n for x, y in ((ax, ay), (bx, by))):
            continue
        length = math.hypot(bx - ax, by - ay)
        if not length:
            continue
        ux, uy = (bx - ax) / length, (by - ay) / length
        for t in range(int(length / 0.8)):
            for side, near, far in ((-1, 1.2, 2.6), (1, 1.2, 2.6), (-1, 2.6, 5), (1, 2.6, 5)):  # two rows each side
                if rng.random() < 0.15:
                    continue  # the odd gap, as in the videos
                off = side * rng.uniform(near, far)  # the walked strip itself stays bare
                along = t * 0.8 + rng.uniform(0, 0.8)
                x, y = ax + ux * along - uy * off, ay + uy * along + ux * off
                if not (w <= x <= e and s <= y <= n):
                    continue
                h = rng.uniform(1.1, 2.2)
                rows.append([round(x * 10), round(y * 10), KINDS.index("grass"), round(h * 10), round(h * 6), rng.randrange(360)])

json.dump(
    {
        "note": "Only trees and tall grass seen in the founder's videos of 21 Dec 2026, placed by eye from the frames against OpenStreetMap paths and buildings (no satellite), so a tree can be up to about 10 m off. Units: decimetres east/north of origin. See scripts/nature/video_trees.py.",
        "origin": [LNG0, LAT0],
        "kinds": KINDS,
        "columns": ["x", "y", "kind", "height", "crown", "turn"],
        "trees": rows,
    },
    open("public/data/campus-trees.json", "w"),
    separators=(",", ":"),
)
print(len(TREES), "trees,", len(rows) - len(TREES), "grass tufts")
