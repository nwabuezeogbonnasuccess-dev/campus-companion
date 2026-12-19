// Pulls every building drawn in OpenStreetMap around ESUT Agbani and saves it as
// public/data/campus-buildings.geojson, which the map draws in 3D.
//
// Why: our map service (OpenFreeMap) only refreshes its copy of OpenStreetMap every
// few weeks. This reads OpenStreetMap directly, so a building traced today shows today.
//
// It also mixes in data/open-buildings-esut.geojson: building outlines Microsoft's AI
// found in satellite photos (see scripts/import-open-buildings.mjs). Those are marked
// source "ai" (unchecked). Wherever OpenStreetMap has a building, the AI shape is dropped.
//
// The same download also makes:
//   public/data/campus-paths.json   every road and path as one connected web, for directions
//   public/data/osm-places.json     named or useful places (pitches, gates, markets...)
//
// Run it with:  npm run pull-buildings
// GitHub also runs it once a day (.github/workflows/pull-buildings.yml).
//
// Map data © OpenStreetMap contributors, under the Open Database Licence (ODbL).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// Keep in step with ESUT_BOUNDS in lib/map-style.ts: [west, south, east, north].
const BBOX = [7.505, 6.285, 7.57, 6.325];
const OUT = "public/data/campus-buildings.geojson";
const AI_FILE = "data/open-buildings-esut.geojson";
// AI outlines have no height. They are shown as 2 storeys: a GUESS chosen by the founder
// so the campus reads as 3D. A building's real storey count replaces it once mapped in OSM.
const AI_STOREYS = 2;
// AI shapes smaller than this (a kiosk or shed) are left out to keep the map clean.
const MIN_AI_AREA_M2 = 30;
const PATHS_OUT = "public/data/campus-paths.json";
const PLACES_OUT = "public/data/osm-places.json";
const API = "https://api.openstreetmap.org/api/0.6/map.json";
// OpenStreetMap asks every program to say who it is.
const USER_AGENT = "campus-companion-map/1.0 (student campus map, one pull per day)";

const STOREY_M = 3.5; // height of one storey, in metres
const DEFAULT_STOREYS = 1; // when nobody has entered the storeys yet

const force = process.argv.includes("--force");

// ---- 1. Download (splitting the area if OpenStreetMap says it is too big) ----

async function download(bbox, depth = 0) {
  const res = await fetch(`${API}?bbox=${bbox.join(",")}`, { headers: { "User-Agent": USER_AGENT } });
  if (res.status === 400 && depth < 3) {
    // Too many points for one request: cut the area into four and try each.
    const [w, s, e, n] = bbox;
    const mx = (w + e) / 2;
    const my = (s + n) / 2;
    const parts = [
      [w, s, mx, my],
      [mx, s, e, my],
      [w, my, mx, n],
      [mx, my, e, n],
    ];
    const elements = [];
    for (const part of parts) elements.push(...(await download(part, depth + 1)));
    return elements;
  }
  if (!res.ok) throw new Error(`OpenStreetMap answered ${res.status} ${res.statusText}`);
  const data = await res.json();
  return data.elements ?? [];
}

// ---- 2. Turn OpenStreetMap ways and relations into building shapes ----

const round = (x) => Math.round(x * 1e7) / 1e7;

function parseMetres(value) {
  if (!value) return undefined;
  const n = parseFloat(String(value).replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function heights(tags) {
  const levels = parseMetres(tags["building:levels"]);
  const height = parseMetres(tags.height) ?? (levels ?? DEFAULT_STOREYS) * STOREY_M;
  const minLevel = parseMetres(tags["building:min_level"]);
  const base = parseMetres(tags.min_height) ?? (minLevel ? minLevel * STOREY_M : 0);
  return { height: Math.round(height * 10) / 10, base: Math.round(base * 10) / 10, storeys: levels ?? null };
}

// Joins a relation's member ways end to end into closed rings.
function joinRings(lines) {
  const rings = [];
  const pool = lines.filter((l) => l.length >= 2).map((l) => [...l]);
  while (pool.length) {
    const ring = pool.shift();
    let grew = true;
    while (ring[0] !== ring[ring.length - 1] && grew) {
      grew = false;
      for (let i = 0; i < pool.length; i++) {
        const l = pool[i];
        const end = ring[ring.length - 1];
        if (l[0] === end) ring.push(...l.slice(1));
        else if (l[l.length - 1] === end) ring.push(...l.slice(0, -1).reverse());
        else continue;
        pool.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (ring.length >= 4 && ring[0] === ring[ring.length - 1]) rings.push(ring);
  }
  return rings;
}

function inside([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Area of an outline in square metres (flat-Earth sum, fine at campus size).
function areaM2(ring) {
  const kx = 111_320 * Math.cos((ring[0][1] * Math.PI) / 180);
  const ky = 111_320;
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    a += ring[i][0] * kx * ring[i + 1][1] * ky - ring[i + 1][0] * kx * ring[i][1] * ky;
  }
  return Math.abs(a / 2);
}

// The middle of a shape (area-weighted), for placing the building's name.
function centroid(ring) {
  let a = 0;
  let x = 0;
  let y = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const f = x0 * y1 - x1 * y0;
    a += f;
    x += (x0 + x1) * f;
    y += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-14) return ring[0];
  return [round(x / (3 * a)), round(y / (3 * a))];
}

function toFeatures(elements, aiShapes) {
  const nodes = new Map();
  const ways = new Map();
  for (const el of elements) {
    if (el.type === "node") nodes.set(el.id, [round(el.lon), round(el.lat)]);
    else if (el.type === "way") ways.set(el.id, el);
  }
  const coords = (ids) => {
    const out = ids.map((id) => nodes.get(id));
    return out.every(Boolean) ? out : null; // skip shapes with missing points
  };

  const buildings = [];
  const add = (osmId, tags, polygons) => {
    const { height, base, storeys } = heights(tags);
    const name = tags["name:en"] || tags.name || null;
    buildings.push({
      polygons,
      properties: {
        source: "osm",
        osm_id: osmId,
        name,
        kind: tags.building === "yes" ? null : tags.building,
        storeys,
        height,
        base,
      },
    });
  };

  // Simple buildings: one closed outline.
  for (const way of ways.values()) {
    const tags = way.tags ?? {};
    if (!tags.building || tags.building === "no") continue;
    if (way.nodes.length < 4 || way.nodes[0] !== way.nodes[way.nodes.length - 1]) continue;
    const ring = coords(way.nodes);
    if (ring) add(`way/${way.id}`, tags, [[ring]]);
  }

  // Buildings made of several pieces, or with courtyards (multipolygon relations).
  for (const rel of elements) {
    if (rel.type !== "relation") continue;
    const tags = rel.tags ?? {};
    if (tags.type !== "multipolygon" || !tags.building || tags.building === "no") continue;
    const lines = { outer: [], inner: [] };
    for (const m of rel.members ?? []) {
      const way = m.type === "way" && ways.get(m.ref);
      if (way) (m.role === "inner" ? lines.inner : lines.outer).push(way.nodes);
    }
    const outers = joinRings(lines.outer).map(coords).filter(Boolean);
    const inners = joinRings(lines.inner).map(coords).filter(Boolean);
    if (!outers.length) continue;
    // Each courtyard goes with the first outline (good enough for campus buildings).
    const polygons = outers.map((outer, i) => (i === 0 ? [outer, ...inners] : [outer]));
    add(`relation/${rel.id}`, tags, polygons);
  }

  buildings.sort((a, b) => a.properties.osm_id.localeCompare(b.properties.osm_id));
  const osmCount = buildings.length;

  // AI-detected outlines, except where OpenStreetMap already has that building.
  const osmOutlines = buildings.flatMap((b) => b.polygons.map((p) => p[0]));
  const osmMiddles = osmOutlines.map(centroid);
  for (const shape of aiShapes) {
    const ring = shape.geometry.coordinates[0];
    if (areaM2(ring) < MIN_AI_AREA_M2) continue;
    const middle = centroid(ring);
    const taken =
      osmOutlines.some((o) => inside(middle, o)) || osmMiddles.some((m) => inside(m, ring));
    if (taken) continue;
    buildings.push({
      polygons: [shape.geometry.coordinates],
      properties: { source: "ai", name: null, kind: null, storeys: null, height: AI_STOREYS * STOREY_M, base: 0 },
    });
  }

  const features = [];
  for (const b of buildings) {
    // A steady id and middle point, so the app can remember and highlight a building.
    const [cx, cy] = centroid(b.polygons[0][0]);
    b.properties.id = b.properties.osm_id ?? `ai/${cx.toFixed(5)},${cy.toFixed(5)}`;
    b.properties.cx = Math.round(cx * 1e6) / 1e6;
    b.properties.cy = Math.round(cy * 1e6) / 1e6;
    features.push({
      type: "Feature",
      properties: b.properties,
      geometry:
        b.polygons.length === 1
          ? { type: "Polygon", coordinates: b.polygons[0] }
          : { type: "MultiPolygon", coordinates: b.polygons },
    });
  }
  return {
    features,
    count: osmCount,
    ai: buildings.length - osmCount,
    named: buildings.filter((b) => b.properties.name).length,
  };
}

// ---- 3. The walking network: every road and path, as points joined by links ----

const WALKABLE = new Set([
  "footway", "path", "pedestrian", "steps", "track", "service", "residential", "unclassified",
  "living_street", "tertiary", "tertiary_link", "secondary", "secondary_link", "primary", "primary_link",
]);
const KINDS = ["footpath", "track", "steps", "road", "main road"];
function kindOf(highway) {
  if (["footway", "path", "pedestrian"].includes(highway)) return 0;
  if (highway === "track") return 1;
  if (highway === "steps") return 2;
  return /^(primary|secondary)/.test(highway) ? 4 : 3;
}

function toPaths(elements) {
  const where = new Map(elements.filter((e) => e.type === "node").map((n) => [n.id, [n.lon, n.lat]]));
  const links = [];
  const names = [];
  const near = new Map(); // point id -> joined point ids
  const join = (a, b) => near.set(a, [...(near.get(a) ?? []), b]);

  for (const way of elements) {
    const t = way.type === "way" ? (way.tags ?? {}) : {};
    if (!WALKABLE.has(t.highway)) continue;
    if (t.foot === "no" || (["private", "no"].includes(t.access) && !["yes", "designated"].includes(t.foot))) continue;
    const label = t["name:en"] || t.name || "";
    if (label && !names.includes(label)) names.push(label);
    for (let i = 1; i < way.nodes.length; i++) {
      const [a, b] = [way.nodes[i - 1], way.nodes[i]];
      if (a === b || !where.has(a) || !where.has(b)) continue;
      links.push([a, b, kindOf(t.highway), label ? names.indexOf(label) : -1]);
      join(a, b);
      join(b, a);
    }
  }

  // Keep only the biggest connected web: a route can never start on a cut-off island.
  let biggest = new Set();
  const seen = new Set();
  for (const start of near.keys()) {
    if (seen.has(start)) continue;
    const group = new Set([start]);
    const todo = [start];
    while (todo.length) {
      for (const next of near.get(todo.pop())) {
        if (!group.has(next)) {
          group.add(next);
          todo.push(next);
        }
      }
    }
    for (const id of group) seen.add(id);
    if (group.size > biggest.size) biggest = group;
  }

  const ids = [...biggest].sort((a, b) => a - b);
  const index = new Map(ids.map((id, i) => [id, i]));
  return {
    source: "© OpenStreetMap contributors, ODbL",
    kinds: KINDS,
    names,
    points: ids.map((id) => where.get(id).map((v) => Math.round(v * 1e6) / 1e6)),
    links: links
      .filter(([a]) => index.has(a))
      .map(([a, b, kind, label]) => [index.get(a), index.get(b), kind, label]),
  };
}

// ---- 4. Named or useful places already in OpenStreetMap ----

// What each kind of place is called, and which group it belongs to (lib/places.ts).
function describe(t) {
  if (t.leisure === "pitch") return ["sport", t.sport === "soccer" ? "Football pitch" : "Sports pitch"];
  if (t.leisure === "stadium" || t.leisure === "sports_centre") return ["sport", "Sports centre"];
  if (t.amenity === "marketplace") return ["shopping", "Market"];
  if (t.amenity === "place_of_worship")
    return ["worship", t.religion === "muslim" ? "Mosque" : t.religion === "christian" ? "Church" : "Place of worship"];
  if (["restaurant", "fast_food", "cafe", "food_court"].includes(t.amenity)) return ["food", "Place to eat"];
  if (["bank", "atm", "bureau_de_change"].includes(t.amenity)) return ["money", t.amenity === "atm" ? "ATM" : "Bank"];
  if (["clinic", "hospital", "doctors", "pharmacy"].includes(t.amenity))
    return ["health", t.amenity === "pharmacy" ? "Pharmacy" : "Clinic"];
  if (t.amenity === "library") return ["study", "Library"];
  if (["bus_station", "taxi"].includes(t.amenity) || t.highway === "bus_stop") return ["transport", "Transport stop"];
  if (["police", "post_office", "townhall"].includes(t.amenity)) return ["office", "Public office"];
  if (t.amenity === "school") return ["other", "School"];
  if (t.shop === "copyshop") return ["printing", "Printing"];
  if (t.shop === "laundry") return ["laundry", "Laundry"];
  if (t.shop) return ["shopping", "Shop"];
  if (t.barrier === "gate") return ["gate", "Gate"];
  if (t.building === "dormitory") return ["hostel", "Hostel"];
  if (t.office) return ["office", "Office"];
  if (t.building && t.building !== "no" && t.name) return ["building", "Building"];
  return null;
}

function toPlaces(elements) {
  const nodes = new Map(elements.filter((e) => e.type === "node").map((n) => [n.id, [n.lon, n.lat]]));
  const [w, s, e, n] = BBOX;
  const places = [];
  for (const el of elements) {
    const t = el.tags;
    if (!t || t.amenity === "university") continue;
    const kind = describe(t);
    if (!kind) continue;
    let at = null;
    if (el.type === "node") at = [el.lon, el.lat];
    else if (el.type === "way") {
      const ring = el.nodes.map((id) => nodes.get(id)).filter(Boolean);
      if (ring.length > 2) at = centroid(ring);
    }
    if (!at || at[0] < w || at[0] > e || at[1] < s || at[1] > n) continue;
    const storeys = parseMetres(t["building:levels"]);
    places.push({
      id: `osm-${el.type}-${el.id}`,
      name: t["name:en"] || t.name || kind[1],
      category: kind[0],
      lng: Math.round(at[0] * 1e6) / 1e6,
      lat: Math.round(at[1] * 1e6) / 1e6,
      ...(t["name:en"] || t.name ? { about: kind[1] } : {}), // so a search for "market" finds it by type
      ...(t.building ? { buildingId: `${el.type}/${el.id}` } : {}),
      ...(storeys ? { floors: storeys } : {}),
      ...(t.opening_hours ? { hours: t.opening_hours } : {}),
    });
  }
  return places.sort((a, b) => a.id.localeCompare(b.id));
}

// ---- 5. Save, but only what changed ----

const elements = await download(BBOX);
const aiShapes = existsSync(AI_FILE) ? JSON.parse(readFileSync(AI_FILE, "utf-8")).features : [];
const { features, count, ai, named } = toFeatures(elements, aiShapes);
const paths = toPaths(elements);
const places = toPlaces(elements);

const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf-8")) : null);
const old = read(OUT);
const oldPaths = read(PATHS_OUT);
const before = old?.metadata?.buildings ?? 0;

// Safety check: if most buildings or paths suddenly vanish, it is more likely a mistake
// or vandalism in OpenStreetMap than real demolition. Keep all the old files.
const lostBuildings = before >= 10 && count < before / 2;
const lostPaths = oldPaths && paths.points.length < oldPaths.points.length / 2;
if (!force && (lostBuildings || lostPaths)) {
  console.error(
    `Stopped: buildings ${before} -> ${count}, path points ${oldPaths?.points.length ?? 0} -> ${paths.points.length}. ` +
      "Check OpenStreetMap, then run with --force.",
  );
  process.exit(1);
}

function save(file, data, changed) {
  if (!changed) return "no change";
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data) + "\n");
  return "saved";
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const buildingFile = {
  type: "FeatureCollection",
  metadata: {
    source: "© OpenStreetMap contributors, ODbL; Microsoft Global ML Building Footprints, ODbL",
    updated: new Date().toISOString().slice(0, 10),
    buildings: count,
    ai_buildings: ai,
    named,
  },
  features,
};
console.log(
  `Buildings: ${count} from OpenStreetMap (${named} named) + ${ai} AI-detected:`,
  save(OUT, buildingFile, !same(old?.features, features)),
);
console.log(`Paths: ${paths.points.length} points, ${paths.links.length} links:`, save(PATHS_OUT, paths, !same(oldPaths, paths)));
console.log(`Places: ${places.length}:`, save(PLACES_OUT, places, !same(read(PLACES_OUT), places)));
