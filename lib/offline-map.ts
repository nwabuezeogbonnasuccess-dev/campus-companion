// Saves the campus part of the map on the phone, so it works with no internet.
// The map arrives in square pieces ("tiles"). Campus needs only a few dozen.
// The service worker (app/sw.ts) answers map requests from this same saved copy.
import { ESUT_BOUNDS } from "@/lib/map-style";

export const MAP_CACHE = "campus-map";
// Our own copy of the campus base map (scripts/pull-basemap.py), served with the app.
export const MAP_PATH = "/basemap/";
const INDEX = `${MAP_PATH}source.json`; // says which version of the base map is on the server
const LETTERS = ["Noto Sans Regular", "Noto Sans Bold"].flatMap((font) =>
  ["0-255", "256-511", "8192-8447"].map((range) => `${MAP_PATH}fonts/${encodeURIComponent(font)}/${range}.pbf`),
);

// Which tiles cover campus at one zoom level (the standard web-map grid).
function tilesAt(z: number): [number, number][] {
  const [[west, south], [east, north]] = ESUT_BOUNDS;
  const n = 2 ** z;
  const column = (lng: number) => Math.floor(((lng + 180) / 360) * n);
  const row = (lat: number) => {
    const r = (lat * Math.PI) / 180;
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  };
  const tiles: [number, number][] = [];
  // One extra tile all round, because the tilted view sees past the edge.
  for (let x = column(west) - 1; x <= column(east) + 1; x++) {
    for (let y = row(north) - 1; y <= row(south) + 1; y++) tiles.push([x, y]);
  }
  return tiles;
}

export async function hasOfflineMap(): Promise<boolean> {
  if (!("caches" in window)) return false;
  const cache = await caches.open(MAP_CACHE);
  return Boolean(await cache.match(INDEX, { ignoreVary: true }));
}

let running: Promise<void> | null = null;

// Downloads anything missing or out of date. `asked` = the student pressed the button.
export function saveOfflineMap(asked = false): Promise<void> {
  running ??= save(asked).finally(() => {
    running = null;
  });
  return running;
}

async function save(asked: boolean) {
  if (!("caches" in window) || !navigator.onLine) throw new Error("offline");
  const link = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (link?.saveData && !asked) return; // data saver is on: wait until they ask

  // "?fresh" makes the service worker fetch this from the internet, not from the saved copy.
  const answer = await fetch(`${INDEX}?fresh`, { cache: "no-store" });
  if (!answer.ok) throw new Error("map server");
  const text = await answer.text();

  const tiles = [10, 11, 12, 13, 14].flatMap((z) => tilesAt(z).map(([x, y]) => `${MAP_PATH}${z}/${x}/${y}.pbf`));
  const wanted = [...LETTERS, ...tiles];
  const cache = await caches.open(MAP_CACHE);
  const missing: string[] = [];
  for (const url of wanted) if (!(await cache.match(url, { ignoreVary: true }))) missing.push(url);

  // A few at a time, so a slow phone stays smooth.
  while (missing.length) {
    await Promise.all(
      missing.splice(0, 4).map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error("map server");
        await cache.put(url, res);
      }),
    );
  }

  // Switch to the new index only once every tile it points to is safely here, then tidy up.
  await cache.put(INDEX, new Response(text, { headers: { "content-type": "application/json" } }));
  // Drop anything else, including pieces saved from OpenFreeMap before the app had its own copy.
  const keep = new Set([INDEX, ...wanted].map((url) => new URL(url, location.href).href));
  for (const request of await cache.keys()) {
    if (!keep.has(request.url)) await cache.delete(request);
  }
}
