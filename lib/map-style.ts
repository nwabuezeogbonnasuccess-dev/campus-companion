import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";

// The campus map's look: "Midnight and sunrise", dark navy with cream labels.
// Base data: OpenStreetMap, served free by OpenFreeMap. This is a DRAFT layer:
// nothing here has been checked on foot yet. Our own verified layer is added on top later.

export const ESUT_CENTER: [number, number] = [7.5372, 6.3052]; // longitude, latitude
export const ESUT_BOUNDS: [[number, number], [number, number]] = [
  [7.505, 6.285], // south-west corner (with room around campus)
  [7.57, 6.325], // north-east corner
];

// Buildings pulled from OpenStreetMap (see scripts/pull-osm-buildings.mjs).
export const BUILDINGS_URL = "/data/campus-buildings.geojson";

const c = {
  page: "#101B33",
  ground: "#132140",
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

export const campusStyle: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  // Warm light from the side, so building walls fall into shade and the blocks read as 3D.
  light: { anchor: "map", position: [1.4, 225, 40], color: "#FFE9D2", intensity: 0.6 },
  sources: {
    osm: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution:
        '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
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
        "fill-extrusion-color": [
          "case",
          ["==", ["get", "source"], "ai"],
          c.wallAi,
          ["to-boolean", ["get", "name"]],
          c.wallNamed,
          c.wall,
        ],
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
      id: "places",
      type: "symbol",
      source: "osm",
      "source-layer": "poi",
      minzoom: 15,
      layout: {
        "text-field": name,
        "text-font": ["Noto Sans Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 15, 11, 18, 14],
        "text-max-width": 9,
        "text-padding": 4,
        "symbol-sort-key": ["get", "rank"],
      },
      paint: { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 1.75 },
    },
    {
      // Names of traced buildings, shown over each one.
      id: "building-names",
      type: "symbol",
      source: "buildings",
      minzoom: 16,
      filter: ["==", ["geometry-type"], "Point"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 16, 11, 19, 15],
        "text-max-width": 8,
        "text-padding": 3,
      },
      paint: { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 1.75 },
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
  ],
};
