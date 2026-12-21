import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";

// The campus map's look: "Midnight and sunrise", dark navy with cream labels, or cream with navy labels in the light theme.
// Base data: OpenStreetMap, served free by OpenFreeMap. This is a DRAFT layer:
// nothing here has been checked on foot yet. Our own verified layer is added on top later.

export const ESUT_CENTER: [number, number] = [7.5372, 6.3052]; // longitude, latitude
export const ESUT_BOUNDS: [[number, number], [number, number]] = [
  [7.505, 6.285], // south-west corner (with room around campus)
  [7.57, 6.325], // north-east corner
];

// Buildings pulled from OpenStreetMap (see scripts/pull-osm-buildings.mjs).
export const BUILDINGS_URL = "/data/campus-buildings.geojson";

// The map has its own colours for each theme (the page colours live in app/globals.css).
const dark = {
  page: "#101B33",
  campus: "#172A50",
  campusEdge: "#3B5590",
  green: "#162848", // vegetation stays in the navy family: no green, by design
  water: "#0B1730",
  road: "#34497A",
  roadMajor: "#4A619A",
  path: "#5C76AE",
  // Building roofs. Light enough to stand out from the navy ground; the side-light
  // below shades the walls darker, so each block reads as 3D.
  wall: "#B9C6E2", // checked in OpenStreetMap, no name yet
  wallNamed: "#F2E6CF", // named: cream, the brightest
  wallAi: "#8C9FC9", // AI-detected outline nobody has checked yet: a step dimmer
  label: "#FAF3E6",
  labelMuted: "#B4BDCF",
  halo: "#101B33",
  sunrise: "#F28C28",
  routeEdge: "#101B33",
  sky: "#8FB8DE",
  sun: "#FFE9D2", // the side-light on buildings
  sunPower: 0.6,
};
const light: typeof dark = {
  page: "#EFE5D2",
  campus: "#FAF3E6",
  campusEdge: "#B9A98A",
  green: "#E9DDC6",
  water: "#BBD2E8",
  road: "#FFFFFF",
  roadMajor: "#FFFFFF",
  path: "#B59F78",
  wall: "#C3CEE4",
  wallNamed: "#8FA6D2",
  wallAi: "#D5DCEB",
  label: "#14213D",
  labelMuted: "#4A5878",
  halo: "#FAF3E6",
  sunrise: "#E07A14",
  routeEdge: "#FFFFFF",
  sky: "#3F7FBF",
  sun: "#FFFFFF", // plain white: a warm light turns pale roofs pink
  sunPower: 0.35,
};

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

const STOREY_M = 3.5; // the same storey height as scripts/pull-osm-buildings.mjs
// Height of each building, using floor counts we know (id -> floors) before the file's own value.
export function buildingHeight(floors: Map<string, number>): ExpressionSpecification {
  if (!floors.size) return ["get", "height"];
  const pairs = [...floors].flatMap(([id, n]) => [id, n * STOREY_M]);
  return ["match", ["get", "id"], ...pairs, ["get", "height"]] as unknown as ExpressionSpecification;
}

export function campusStyle(lightTheme: boolean): StyleSpecification {
  const c = lightTheme ? light : dark;
  return {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  // Warm light from the side, so building walls fall into shade and the blocks read as 3D.
  light: { anchor: "map", position: [1.4, 225, 40], color: c.sun, intensity: c.sunPower },
  sources: {
    osm: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution:
        '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
    },
    places: empty,
    route: empty,
    accuracy: empty,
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
    {
      id: "paths",
      type: "line",
      source: "osm",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", ["path", "track"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.path, "line-width": width(0.8, 3), "line-dasharray": [2, 1.5] },
    },
    {
      id: "roads-minor",
      type: "line",
      source: "osm",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", ["minor", "service", "tertiary"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.road, "line-width": width(1.5, 10) },
    },
    {
      id: "roads-major",
      type: "line",
      source: "osm",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary", "secondary"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.roadMajor, "line-width": width(2.5, 16) },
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
      filter: ["!=", ["geometry-type"], "Point"],
      paint: {
"fill-extrusion-color": buildingColour(lightTheme, [], []),
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-base": ["get", "base"],
        "fill-extrusion-opacity": 0.95,
        "fill-extrusion-vertical-gradient": true,
      },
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
      id: "place-dots",
      type: "circle",
      source: "places",
      minzoom: 14.5,
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 15, 4, 18, 8],
        "circle-color": ["case", ["==", ["get", "source"], "osm"], c.label, c.sunrise],
        "circle-stroke-color": c.halo,
        "circle-stroke-width": 2,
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
