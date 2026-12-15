// One-off import: building outlines that Microsoft's AI found in satellite photos
// ("Global ML Building Footprints", open data under the ODbL licence).
// Keeps only buildings on or just around the ESUT campus, and saves them to
// data/open-buildings-esut.geojson. scripts/pull-osm-buildings.mjs then mixes them
// with the buildings in OpenStreetMap: wherever OSM has a building, OSM wins.
//
// These shapes are NOT checked. Some are wrong (two blocks merged, sheds, missed
// buildings under trees). The map labels them as unchecked until someone confirms them.
//
// To redo the import:
//   1. Find the files for quadkeys 122221230 and 122221232 in
//      https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv
//   2. Download both .csv.gz files (about 90 MB together), outside the project folder.
//   3. node scripts/import-open-buildings.mjs <file1.csv.gz> <file2.csv.gz>

import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import { dirname } from "node:path";

const OUT = "data/open-buildings-esut.geojson";
const CAMPUS_WAY = 1433092440; // ESUT's campus outline in OpenStreetMap
const MARGIN_M = 120; // also keep buildings just outside the fence (gates, banks, shops)
const USER_AGENT = "campus-companion-map/1.0 (student campus map)";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("Give the downloaded .csv.gz files. See the notes at the top of this script.");
  process.exit(1);
}

// ---- The campus outline, from OpenStreetMap ----
const res = await fetch(`https://api.openstreetmap.org/api/0.6/way/${CAMPUS_WAY}/full.json`, {
  headers: { "User-Agent": USER_AGENT },
});
if (!res.ok) throw new Error(`OpenStreetMap answered ${res.status}`);
const els = (await res.json()).elements;
const nodes = new Map(els.filter((e) => e.type === "node").map((e) => [e.id, [e.lon, e.lat]]));
const campus = els.find((e) => e.type === "way").nodes.map((id) => nodes.get(id));

// Distances in metres, on a flat patch of Earth (fine at campus size).
const M_PER_DEG_LAT = 111_320;
const M_PER_DEG_LON = 111_320 * Math.cos((6.3 * Math.PI) / 180);

function inside([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function metresToEdge([x, y], ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length - 1; i++) {
    const ax = ring[i][0] * M_PER_DEG_LON, ay = ring[i][1] * M_PER_DEG_LAT;
    const bx = ring[i + 1][0] * M_PER_DEG_LON, by = ring[i + 1][1] * M_PER_DEG_LAT;
    const px = x * M_PER_DEG_LON, py = y * M_PER_DEG_LAT;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
  }
  return best;
}

const middle = (ring) => {
  const pts = ring.slice(0, -1);
  return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
};

// Quick box test first, so 8,000+ town buildings are skipped cheaply.
const xs = campus.map((p) => p[0]);
const ys = campus.map((p) => p[1]);
const pad = MARGIN_M / M_PER_DEG_LAT;
const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];

// ---- Read Microsoft's files line by line ----
const r6 = (v) => Math.round(v * 1e6) / 1e6; // about 10 cm, plenty for a footprint
const features = [];
for (const file of files) {
  const lines = createInterface({ input: createReadStream(file).pipe(createGunzip()) });
  for await (const line of lines) {
    let f;
    try {
      f = JSON.parse(line);
    } catch {
      continue;
    }
    if (f?.geometry?.type !== "Polygon") continue;
    const ring = f.geometry.coordinates[0];
    const c = middle(ring);
    if (c[0] < box[0] || c[0] > box[2] || c[1] < box[1] || c[1] > box[3]) continue;
    if (!inside(c, campus) && metresToEdge(c, campus) > MARGIN_M) continue;
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "Polygon", coordinates: f.geometry.coordinates.map((r) => r.map(([x, y]) => [r6(x), r6(y)])) },
    });
  }
}
features.sort((a, b) => a.geometry.coordinates[0][0][0] - b.geometry.coordinates[0][0][0] || a.geometry.coordinates[0][0][1] - b.geometry.coordinates[0][0][1]);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify({
    type: "FeatureCollection",
    metadata: {
      source: "Microsoft Global ML Building Footprints (2026-02-03 release), ODbL",
      imported: new Date().toISOString().slice(0, 10),
      buildings: features.length,
    },
    features,
  }) + "\n",
);
console.log(`Saved ${features.length} AI-detected buildings on and around campus.`);
