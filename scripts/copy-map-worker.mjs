// MapLibre draws the map using a helper (a "worker") that runs in the background.
// It must be served as its own file, so we copy it into public/ before every dev run and build.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public", { recursive: true });
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre-gl-worker.mjs");
console.log("Copied the map worker to public/maplibre-gl-worker.mjs");
