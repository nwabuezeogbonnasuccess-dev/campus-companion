import type { ExpressionSpecification, FilterSpecification, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { daylightAt, groundFolder } from "@/lib/daylight";

// The campus map's look: "Midnight and sunrise", dark navy with cream labels, or cream with navy labels in the light theme.
// Base data: OpenStreetMap, from OpenFreeMap, kept on our own server. This is a DRAFT layer:
// nothing here has been checked on foot yet. Our own verified layer is added on top later.

export const ESUT_CENTER: [number, number] = [7.539, 6.3052]; // longitude, latitude
export const ESUT_BOUNDS: [[number, number], [number, number]] = [
  [7.505, 6.285], // south-west corner (with room around campus)
  [7.57, 6.325], // north-east corner
];

// Buildings pulled from OpenStreetMap (see scripts/pull-osm-buildings.mjs).
export const BUILDINGS_URL = "/data/campus-buildings.geojson";

// The map has its own colours for each theme (the page colours live in app/globals.css).
// The ground is ESUT's own red earth, picked from the founder's campus photos and darkened a
// little so that buildings and paths stand out. Menus and buttons stay navy and orange.
const dark = {
  page: "#875A41", // beyond campus
  campus: "#A26C4B",
  campusEdge: "#E3C194",
  green: "#926246", // vegetation: a shade of the earth, no green, by design
  water: "#4A6C96",
  roadEdge: "#6A4531",
  road: "#57525A", // tarred
  roadMajor: "#47444E",
  path: "#F4DCB4", // worn footpaths: the brightest line on the ground, so shortcuts are easy to spot
  // Building roofs. The side-light below shades the walls darker, so each block reads as 3D.
  wall: "#DCCDB8", // checked in OpenStreetMap, no name yet
  wallNamed: "#F2E6CF", // named: cream, the brightest
  wallAi: "#C8B198", // AI-detected outline nobody has checked yet: a step dimmer
  label: "#FAF3E6",
  labelMuted: "#F0DFC6",
  halo: "#101B33",
  sunrise: "#F28C28",
  routeEdge: "#101B33",
  sky: "#8FB8DE",
  sun: "#FFE9D2", // the side-light on buildings
  sunPower: 0.5,
};
const light: typeof dark = {
  ...dark,
  page: "#B27F5B",
  campus: "#C48F68",
  campusEdge: "#7A4F36",
  green: "#B98560",
  water: "#7FA3CB",
  roadEdge: "#8A5C40",
  road: "#76707A",
  roadMajor: "#625E68",
  path: "#FFF1D6",
  label: "#14213D",
  labelMuted: "#2A3552",
  halo: "#FAF3E6",
  sun: "#FFFFFF", // plain white: a warm light turns pale roofs pink
  sunPower: 0.35,
};

// The flat map: a clean plan drawn in our own palette, chosen by the founder on 30 Dec 2026
// (option B, "Night earth"): navy ground, buildings edged in laterite, footpaths as orange dashes.
// Pins keep their shapes and colours in both looks (lib/pins.ts). No ground pictures, 3D models or trees. Light theme: the same on cream.
const flatDark = {
  page: "#101B33",
  campus: "#1A2A4C",
  campusEdge: "#B4602F",
  road: "#2E4170",
  path: "#F5A04F",
  building: "#3D2C2A",
  buildingEdge: "#B4602F",
};
const flatLight: typeof flatDark = {
  page: "#FAF3E6",
  campus: "#F1E8D6",
  campusEdge: "#B4602F",
  road: "#E0D4BD",
  path: "#A8540C",
  building: "#EBD9C4",
  buildingEdge: "#B4602F",
};

// Layers that only belong to one look. "models" is the Three.js layer of real buildings and trees.
const ONLY_3D = ["landcover", "park", "ground", "path-edges", "road-edges", "paths", "roads-minor", "roads-major", "buildings-3d", "models"];
const ONLY_FLAT = ["flat-roads", "flat-paths", "flat-buildings", "flat-building-edges", "flat-footprints", "flat-footprint-edges"];

// Switches between the 3D map and the flat plan without reloading anything.
export function setLook(map: MapLibreMap, flat: boolean, lightTheme: boolean) {
  const c = lightTheme ? light : dark;
  const f = lightTheme ? flatLight : flatDark;
  const show = (id: string, on: boolean) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
  ONLY_3D.forEach((id) => show(id, !flat));
  ONLY_FLAT.forEach((id) => show(id, flat));
  map.setPaintProperty("background", "background-color", flat ? f.page : c.page);
  map.setPaintProperty("campus", "fill-color", flat ? f.campus : c.campus);
  map.setPaintProperty("campus-edge", "line-color", flat ? f.campusEdge : c.campusEdge);
}

// In the flat plan, the chosen building fills orange like in 3D.
export function flatBuildingColour(lightTheme: boolean, selected: string[]): ExpressionSpecification {
  return ["case", ["in", ["get", "id"], ["literal", selected]], (lightTheme ? light : dark).sunrise, (lightTheme ? flatLight : flatDark).building];
}

// The same for our real buildings' own outlines (from the 3D models, lib/footprint.ts), by place.
export function flatFootprintColour(lightTheme: boolean, selectedPlace: string | null): ExpressionSpecification {
  return ["case", ["==", ["get", "placeId"], selectedPlace ?? ""], (lightTheme ? light : dark).sunrise, (lightTheme ? flatLight : flatDark).building];
}

// Only the pins of one chip's group (null = all places).
export const pinFilter = (group: string | null): FilterSpecification | null => (group ? ["==", ["get", "group"], group] : null);

// Wider lines as you zoom in.
const width = (z14: number, z18: number): ExpressionSpecification => [
  "interpolate",
  ["exponential", 1.6],
  ["zoom"],
  14,
  z14,
  18,
  z18,
];

const name: ExpressionSpecification = ["coalesce", ["get", "name:en"], ["get", "name"]];

// Places, the route and the GPS circle start empty; components/map fills them in.
const empty = { type: "geojson" as const, data: { type: "FeatureCollection" as const, features: [] } };

// Colour of each building; the selected one (by the ids of its outlines) lights up orange.
export function buildingColour(lightTheme: boolean, selected: string[], named: string[]): ExpressionSpecification {
  const c = lightTheme ? light : dark;
  return [
    "case",
    ["in", ["get", "id"], ["literal", selected]],
    c.sunrise,
    ["any", ["to-boolean", ["get", "name"]], ["in", ["get", "id"], ["literal", named]]],
    c.wallNamed,
    ["==", ["get", "source"], "ai"],
    c.wallAi,
    c.wall,
  ];
}

// Which outlines a layer shows: only these ones, or every block except these.
export const onlyBuildings = (ids: string[]): FilterSpecification => ["in", ["get", "id"], ["literal", ids]];
const noBuildings = onlyBuildings([]);
export const blocksExcept = (ids: string[]): FilterSpecification => [
  "all",
  ["!=", ["geometry-type"], "Point"],
  ["!", ["in", ["get", "id"], ["literal", ids]]],
];

const STOREY_M = 3.5; // the same storey height as scripts/pull-osm-buildings.mjs
// Height of each building, using floor counts we know (id -> floors) before the file's own value.
export function buildingHeight(floors: Map<string, number>): ExpressionSpecification {
  if (!floors.size) return ["get", "height"];
  const pairs = [...floors].flatMap(([id, n]) => [id, n * STOREY_M]);
  return ["match", ["get", "id"], ...pairs, ["get", "height"]] as unknown as ExpressionSpecification;
}

// The light on the map at this moment: the sun's real direction and strength, and how much the
// ground keeps its daytime brightness (lib/daylight.ts). Used when the style is made, then every few minutes.
function lightNow(lightTheme: boolean) {
  const c = lightTheme ? light : dark;
  const now = daylightAt();
  const [east, up, south] = now.toSun;
  const bearing = (Math.atan2(east, -south) * 180) / Math.PI;
  const fromAbove = 90 - (Math.asin(up) * 180) / Math.PI;
  return {
    light: { anchor: "map" as const, position: [1.4, (bearing + 360) % 360, fromAbove] as [number, number, number], color: c.sun, intensity: c.sunPower * (0.55 + 0.45 * now.shade) },
    groundBrightness: (lightTheme ? 1 : 0.88) * now.shade,
  };
}

// Moves the map's light along with the sun, without rebuilding the map.
export function followSun(map: MapLibreMap, lightTheme: boolean) {
  const now = lightNow(lightTheme);
  map.setLight(now.light);
  if (map.getLayer("ground")) map.setPaintProperty("ground", "raster-brightness-max", now.groundBrightness);
}

export function campusStyle(lightTheme: boolean): StyleSpecification {
  const c = lightTheme ? light : dark;
  return {
  version: 8,
  // The letters for labels, and the roads and land below, are our own copy of the campus part of
  // the OpenFreeMap base map (scripts/pull-basemap.py), so the map never waits on another server.
  glyphs: "/basemap/fonts/{fontstack}/{range}.pbf",
  // Warm light from where the sun really is, so building walls fall into shade and the blocks read as 3D.
  light: lightNow(lightTheme).light,
  sources: {
    osm: {
      type: "vector",
      tiles: ["/basemap/{z}/{x}/{y}.pbf"],
      minzoom: 10,
      maxzoom: 14, // closer than this, the map enlarges level 14, as OpenFreeMap itself does
      bounds: [7.505, 6.285, 7.57, 6.325], // only campus was copied: nothing is asked for outside it
      attribution:
        'Base map from <a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
    },
    places: empty,
    route: empty,
    ways: empty, // roads and paths, from public/data/campus-paths.json
    shortcuts: empty,
    areas: empty,
    accuracy: empty,
    footprints: empty, // our real buildings seen from above, filled in as the 3D models load
    // The ground itself: dry grass, green patches, burnt patches and bare red earth, painted from
    // the Copernicus Sentinel-2 image of 19 Dec 2026 (10 m detail) in colours measured from the
    // founder's videos. Made by the ground painter kept with the 3D model scripts.
    ground: {
      type: "raster",
      // green in the rainy season (April to October), dry the rest of the year
      tiles: [`${groundFolder()}/{z}/{x}/{y}.webp?v=2`], // bump v when the ground is repainted, so phones drop old copies
      tileSize: 256,
      minzoom: 14,
      maxzoom: 18,
      bounds: [7.522, 6.292, 7.562, 6.322],
      attribution: "Ground cover: modified Copernicus Sentinel data 2026",
    },
    buildings: {
      type: "geojson",
      data: BUILDINGS_URL,
      attribution:
        'Some building outlines: <a href="https://github.com/microsoft/GlobalMLBuildingFootprints" target="_blank">Microsoft</a> (ODbL)',
    },
  },
  layers: [
    { id: "background", type: "background", paint: { "background-color": c.page } },
    {
      id: "landcover",
      type: "fill",
      source: "osm",
      "source-layer": "landcover",
      paint: { "fill-color": c.green, "fill-opacity": 0.8 },
    },
    {
      id: "campus",
      type: "fill",
      source: "osm",
      "source-layer": "landuse",
      filter: ["in", ["get", "class"], ["literal", ["university", "college", "school"]]],
      paint: { "fill-color": c.campus },
    },
    {
      id: "ground",
      type: "raster",
      source: "ground",
      minzoom: 13.5,
      paint: {
        "raster-opacity": ["interpolate", ["linear"], ["zoom"], 13.5, 0, 14.5, 1],
        "raster-brightness-max": lightNow(lightTheme).groundBrightness, // darker at night, and a touch darker in the dark theme
        "raster-fade-duration": 0,
      },
    },
    {
      id: "campus-edge",
      type: "line",
      source: "osm",
      "source-layer": "landuse",
      filter: ["in", ["get", "class"], ["literal", ["university", "college", "school"]]],
      paint: { "line-color": c.campusEdge, "line-width": 1.2, "line-dasharray": [3, 2] },
    },
    {
      id: "park",
      type: "fill",
      source: "osm",
      "source-layer": "park",
      paint: { "fill-color": c.green },
    },
    {
      id: "water",
      type: "fill",
      source: "osm",
      "source-layer": "water",
      paint: { "fill-color": c.water },
    },
    // Roads and paths come from the same file as the walking directions, refreshed from
    // OpenStreetMap every day, so a newly mapped shortcut shows here and in directions together.
    {
      id: "path-edges",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["footpath", "track", "steps"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.roadEdge, "line-width": width(3.2, 9) },
    },
    {
      id: "road-edges",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["road", "main road"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.roadEdge, "line-width": width(4.5, 19) },
    },
    {
      id: "paths",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["footpath", "track", "steps"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.path, "line-width": width(1.6, 5.5) },
    },
    {
      id: "roads-minor",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["road"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.road, "line-width": width(2.5, 13) },
    },
    {
      id: "roads-major",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["main road"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.roadMajor, "line-width": width(3.5, 16) },
    },
    // The flat plan's roads and paths (hidden until the flat look is chosen, see setLook).
    {
      id: "flat-roads",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["road", "main road"]]],
      layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
      paint: { "line-color": (lightTheme ? flatLight : flatDark).road, "line-width": width(3, 14) },
    },
    {
      id: "flat-paths",
      type: "line",
      source: "ways",
      filter: ["in", ["get", "kind"], ["literal", ["footpath", "track", "steps"]]],
      layout: { "line-join": "round", visibility: "none" },
      paint: { "line-color": (lightTheme ? flatLight : flatDark).path, "line-width": width(1.4, 3.5), "line-dasharray": [2, 1.5] },
    },
    {
      id: "accuracy",
      type: "fill",
      source: "accuracy",
      paint: { "fill-color": c.sky, "fill-opacity": 0.18 },
    },
    {
      id: "route-edge",
      type: "line",
      source: "route",
      filter: ["==", ["get", "part"], "line"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.routeEdge, "line-width": width(7, 15) },
    },
    {
      id: "route",
      type: "line",
      source: "route",
      filter: ["==", ["get", "part"], "line"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.sunrise, "line-width": width(4, 9) },
    },
    {
      // The straight hop between a path and a door. Dotted, because nobody has mapped it.
      id: "route-hop",
      type: "line",
      source: "route",
      filter: ["==", ["get", "part"], "hop"],
      layout: { "line-cap": "round" },
      paint: { "line-color": c.sunrise, "line-width": width(2.5, 5), "line-dasharray": [0.1, 2] },
    },
    {
      // 3D buildings, read straight from OpenStreetMap by scripts/pull-osm-buildings.mjs
      // (OpenFreeMap's copy lags weeks behind, so its building layer is not used).
      // Height: OSM "height", else storeys × 3.5 m, else one storey. Named buildings are lighter;
      // AI-detected outlines (source "ai", not yet checked) are dimmer.
      id: "buildings-3d",
      type: "fill-extrusion",
      source: "buildings",
      minzoom: 14,
      filter: blocksExcept([]),
      paint: {
        "fill-extrusion-color": buildingColour(lightTheme, [], []),
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-base": ["get", "base"],
        "fill-extrusion-opacity": 0.95,
        "fill-extrusion-vertical-gradient": true,
      },
    },
    {
      // Unseen blocks where our real 3D buildings stand, so that tapping a building still works.
      id: "model-taps",
      type: "fill-extrusion",
      source: "buildings",
      minzoom: 14,
      filter: noBuildings,
      paint: { "fill-extrusion-height": ["get", "height"], "fill-extrusion-opacity": 0 },
    },
    {
      // The flat plan's buildings: every outline, plain, with a laterite edge.
      id: "flat-buildings",
      type: "fill",
      source: "buildings",
      minzoom: 14,
      filter: blocksExcept([]),
      layout: { visibility: "none" },
      paint: { "fill-color": flatBuildingColour(lightTheme, []) },
    },
    {
      id: "flat-building-edges",
      type: "line",
      source: "buildings",
      minzoom: 14,
      filter: blocksExcept([]),
      layout: { visibility: "none" },
      paint: { "line-color": (lightTheme ? flatLight : flatDark).buildingEdge, "line-width": ["interpolate", ["linear"], ["zoom"], 15, 0.6, 19, 1.6] },
    },
    {
      // Our real buildings in the flat plan: their exact shape from the 3D models, not OpenStreetMap's rough outline.
      id: "flat-footprints",
      type: "fill",
      source: "footprints",
      layout: { visibility: "none" },
      paint: { "fill-color": flatFootprintColour(lightTheme, null) },
    },
    {
      id: "flat-footprint-edges",
      type: "line",
      source: "footprints",
      layout: { visibility: "none", "line-join": "round" },
      paint: { "line-color": (lightTheme ? flatLight : flatDark).buildingEdge, "line-width": ["interpolate", ["linear"], ["zoom"], 15, 0.8, 19, 2] },
    },
    {
      // The route again, faintly, over the buildings: a building can never hide the way.
      id: "route-over",
      type: "line",
      source: "route",
      filter: ["==", ["get", "part"], "line"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.sunrise, "line-width": width(4, 9), "line-opacity": 0.55 },
    },
    {
      id: "shortcut-names",
      type: "symbol",
      source: "shortcuts",
      minzoom: 16.5,
      layout: {
        "symbol-placement": "line-center",
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Bold"],
        "text-size": 13,
        "text-rotation-alignment": "viewport", // upright and readable, not lying along the path
        "text-pitch-alignment": "viewport",
      },
      paint: { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 1.75 },
    },
    {
      // Whole areas, such as the lodges: wide, quiet letters that fade out close up.
      id: "area-names",
      type: "symbol",
      source: "areas",
      minzoom: 14.5,
      maxzoom: 18,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Bold"],
        "text-size": 14,
        "text-letter-spacing": 0.25,
      },
      paint: { "text-color": c.label, "text-opacity": 0.75, "text-halo-color": c.halo, "text-halo-width": 1.5 },
    },
    {
      id: "road-names",
      type: "symbol",
      source: "osm",
      "source-layer": "transportation_name",
      minzoom: 15,
      layout: {
        "symbol-placement": "line",
        "text-field": name,
        "text-font": ["Noto Sans Regular"],
        "text-size": 12,
      },
      paint: { "text-color": c.labelMuted, "text-halo-color": c.halo, "text-halo-width": 1.5 },
    },
    {
      id: "town-names",
      type: "symbol",
      source: "osm",
      "source-layer": "place",
      maxzoom: 16,
      layout: { "text-field": name, "text-font": ["Noto Sans Bold"], "text-size": 14 },
      paint: { "text-color": c.labelMuted, "text-halo-color": c.halo, "text-halo-width": 1.5 },
    },
    {
      // Each kind of place has its own shape and colour (lib/pins.ts). The pictures are drawn on the
      // phone the first time the map asks for them ("styleimagemissing" in components/CampusMap.tsx).
      id: "place-dots",
      type: "symbol",
      source: "places",
      minzoom: 14.5,
      layout: {
        "icon-image": ["concat", "pin-", ["get", "group"]],
        "icon-size": ["interpolate", ["linear"], ["zoom"], 15, 0.6, 18, 1],
        "icon-allow-overlap": true,
        "icon-pitch-alignment": "viewport",
      },
    },
    {
      id: "place-names",
      type: "symbol",
      source: "places",
      minzoom: 15.5,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 15.5, 11, 19, 15],
        "text-max-width": 9,
        "text-anchor": "top",
        "text-offset": [0, 0.8],
        "text-optional": true,
      },
      paint: { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 1.75 },
    },
  ],
  };
}
