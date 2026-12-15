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
    features.push({
      type: "Feature",
      properties: b.properties,
      geometry:
        b.polygons.length === 1
          ? { type: "Polygon", coordinates: b.polygons[0] }
          : { type: "MultiPolygon", coordinates: b.polygons },
    });
  }
  // A label point for each named building.
  for (const b of buildings) {
    if (!b.properties.name) continue;
    features.push({
      type: "Feature",
      properties: { osm_id: b.properties.osm_id, name: b.properties.name, height: b.properties.height },
      geometry: { type: "Point", coordinates: centroid(b.polygons[0][0]) },
    });
  }
  return {
    features,
    count: osmCount,
    ai: buildings.length - osmCount,
    named: buildings.filter((b) => b.properties.name).length,
  };
}

// ---- 3. Save, but only if something changed ----

const elements = await download(BBOX);
const aiShapes = existsSync(AI_FILE) ? JSON.parse(readFileSync(AI_FILE, "utf-8")).features : [];
const { features, count, ai, named } = toFeatures(elements, aiShapes);

let previous = null;
if (existsSync(OUT)) previous = JSON.parse(readFileSync(OUT, "utf-8"));
const before = previous?.metadata?.buildings ?? 0;

if (JSON.stringify(previous?.features) === JSON.stringify(features)) {
  console.log(`No change: ${count} OpenStreetMap buildings (${named} named) + ${ai} AI-detected.`);
  process.exit(0);
}

// Safety check: if most buildings suddenly vanish, it is more likely a mistake or
// vandalism in OpenStreetMap than real demolition. Keep the old file.
if (!force && before >= 10 && count < before / 2) {
  console.error(`Stopped: buildings fell from ${before} to ${count}. Check OpenStreetMap, then run with --force.`);
  process.exit(1);
}

const out = {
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
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out) + "\n");
console.log(`Saved ${count} OpenStreetMap buildings (${named} named), was ${before}; plus ${ai} AI-detected.`);
