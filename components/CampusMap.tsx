"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent, Marker } from "maplibre-gl";
import { CircleHelp, Flag, LocateFixed, Menu, Search } from "lucide-react";
import { Button } from "@/components/map/bits";
import { LostPanel } from "@/components/map/LostPanel";
import { HostBar, InviteSheet, SharingBar, stopSharing, useSharing } from "@/components/map/Meet";
import { MeetPanel, type Spot } from "@/components/map/MeetPanel";
import { PlaceKey } from "@/components/map/PlaceKey";
import { PlaceForm } from "@/components/map/PlaceForm";
import { PlaceSheet } from "@/components/map/PlaceSheet";
import { ReportForm } from "@/components/map/ReportForm";
import { RoutePanel } from "@/components/map/RoutePanel";
import { SearchPanel } from "@/components/map/SearchPanel";
import { SideMenu } from "@/components/map/SideMenu";
import { Walk } from "@/components/map/Walk";
import { WalkView } from "@/components/WalkView";
import { areas, buildingModels, shortcuts } from "@/content/models";
import { circle, formatDistance, metresBetween, type LngLat } from "@/lib/geo";
import { gps, useGps } from "@/lib/location";
import {
  blocksExcept,
  buildingColour,
  buildingHeight,
  campusStyle,
  flatBuildingColour,
  flatFootprintColour,
  onlyBuildings,
  pinFilter,
  setLook,
  ESUT_BOUNDS,
  ESUT_CENTER,
  followSun,
} from "@/lib/map-style";
import type { ModelLayer } from "@/lib/models";
import { hasOfflineMap, saveOfflineMap } from "@/lib/offline-map";
import { PIN_RATIO, pinImage, pinLook } from "@/lib/pins";
import { readInvite, walkingMeet, hostedMeet, type Invite } from "@/lib/meet-client";
import { groupOf, groups, inGroup, outlines, placePoint, rememberRecent, usePlaces, type Group, type Place } from "@/lib/places";
import { findRoute, loadNetwork, type PathsFile, type Route } from "@/lib/routing";
import { settings } from "@/lib/settings";

const TILTED = { pitch: 60, bearing: -20, zoom: 18.1 }; // close enough that buildings read at a glance (about 200 m across a phone)
const FLAT = { pitch: 0, bearing: 0, zoom: 17.7 };

type Ready = { map: MapLibreMap; makeMarker: (className: string) => Marker };
type Trouble = "offline" | "unsupported" | null;

// What is open on top of the map. Only one thing at a time.
type Panel =
  | { kind: "none" }
  | { kind: "search"; query: string; choosingStart: boolean }
  | { kind: "pick"; choosingStart: boolean; forMeet?: boolean } // pointing at a spot with the crosshair
  | { kind: "place"; place: Place }
  | { kind: "edit"; place: Place }
  | { kind: "report"; at: LngLat; placeId?: string; placeName?: string }
  | { kind: "route" }
  | { kind: "walk"; preview: boolean }
  | { kind: "lost" } // "I'm lost": where am I, and what's around me
  | { kind: "meet"; spot: Spot | null } // Meet a friend: making the invite
  | { kind: "invite"; invite: Invite }; // a friend's invite, opened from their link

type Start = "me" | { name: string; at: LngLat };
type Trip = { to: Place; from: Start; route: Route | null; problem: string | null };

const NONE: Panel = { kind: "none" };

// Other pages open the map on something by putting it after the # in the address.
function readHash() {
  return window.location.hash;
}
function watchHash(tell: () => void) {
  window.addEventListener("hashchange", tell);
  return () => window.removeEventListener("hashchange", tell);
}
function clearHash() {
  if (!window.location.hash) return;
  window.history.replaceState(window.history.state, "", window.location.pathname);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
function panelFromHash(hash: string, places: Place[]): Panel {
  const [key, ...rest] = hash.slice(1).split("=");
  let value = rest.join("=");
  try {
    value = decodeURIComponent(value);
  } catch {
    return NONE; // a broken link
  }
  if (key === "find") return { kind: "search", query: value, choosingStart: false };
  if (key === "meet") {
    const invite = readInvite(value);
    return invite && onCampus(invite.at) ? { kind: "invite", invite } : NONE;
  }
  if (key === "place") {
    const place = places.find((p) => p.id === value);
    return place ? { kind: "place", place } : NONE;
  }
  if (key === "at") {
    const [lng, lat, ...name] = value.split(",");
    const at: LngLat = [Number(lng), Number(lat)];
    if (!onCampus(at)) return NONE;
    const label = name.join(",").slice(0, 80) || "Shared spot";
    return {
      kind: "place",
      place: { id: `shared-${value}`, name: label, category: "other", lng: at[0], lat: at[1], source: "shared" },
    };
  }
  return NONE;
}

function onCampus([lng, lat]: LngLat): boolean {
  const [[w, s], [e, n]] = ESUT_BOUNDS;
  return lng >= w && lng <= e && lat >= s && lat <= n;
}

const points = (list: Place[]) => ({
  type: "FeatureCollection" as const,
  features: list.map((p) => ({
    type: "Feature" as const,
    properties: { id: p.id, name: p.name, source: p.source, group: groupOf(p.category) },
    geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
  })),
});

const lines = (parts: ["line" | "hop", LngLat[]][]) => ({
  type: "FeatureCollection" as const,
  features: parts
    .filter(([, line]) => line.length > 1)
    .map(([part, coordinates]) => ({
      type: "Feature" as const,
      properties: { part },
      geometry: { type: "LineString" as const, coordinates },
    })),
});

// Every road and path as lines, grouped by kind so that each kind gets its own look.
const waysOf = ({ kinds, points: at, links }: PathsFile) => ({
  type: "FeatureCollection" as const,
  features: kinds.map((kind, i) => ({
    type: "Feature" as const,
    properties: { kind },
    geometry: {
      type: "MultiLineString" as const,
      coordinates: links.filter((l) => l[2] === i).map(([a, b]) => [at[a], at[b]]),
    },
  })),
});

const areaNames = {
  type: "FeatureCollection" as const,
  features: areas.map(({ name, at }) => ({
    type: "Feature" as const,
    properties: { name },
    geometry: { type: "Point" as const, coordinates: at },
  })),
};

const shortcutNames = {
  type: "FeatureCollection" as const,
  features: shortcuts.map(({ name, line }) => ({
    type: "Feature" as const,
    properties: { name },
    geometry: { type: "LineString" as const, coordinates: line },
  })),
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isLight = () => document.documentElement.getAttribute("data-theme") === "light";

// The interactive campus map. Drag to move, pinch to zoom, two fingers to tilt and turn.
export function CampusMap() {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [trouble, setTrouble] = useState<Trouble>(null);
  const [flatChoice, setFlat] = useState<boolean | null>(null); // null = as chosen in Settings
  const [menu, setMenu] = useState(false); // the side menu
  const [group, setGroup] = useState<Group | null>(null); // the chip that is on (null = all places)
  const [crowd, setCrowd] = useState<{ named: number; total: number } | null>(null);
  const [modelsIn, setModelsIn] = useState(false);
  const [orbit, setOrbit] = useState<string | null>(null); // the 3D building being looked around
  const [opened, setOpened] = useState<Panel>(NONE);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modelled, setModelled] = useState<string[]>([]); // places whose real 3D building is showing
  const [walking, setWalking] = useState<{ at: LngLat; facing: number } | null>(null); // the eye-level view, when open
  const models = useRef<ModelLayer | null>(null);
  const latestPlan = useRef(0);

  const places = usePlaces();
  const here = useGps();
  const { view } = settings.use();
  const flat = flatChoice ?? view === "2d";
  const hosting = hostedMeet.use();
  const sharing = useSharing((invite) => setNotice(`You've arrived. ${invite.from} can see you're here.`));
  const hash = useSyncExternalStore(watchHash, readHash, () => "");
  const panel = opened.kind === "none" ? panelFromHash(hash, places) : opened;
  const me = here.fix && onCampus(here.fix.at) ? here.fix.at : null;
  const selected = panel.kind === "place" || panel.kind === "edit" ? panel.place : null;
  const map = ready?.map ?? null;

  function open(next: Panel) {
    clearHash();
    setNotice(null);
    setOpened(next);
  }

  // ---- Start the map ----

  const tapped = useEffectEvent((event: MapMouseEvent) => {
    if (panel.kind === "pick" || panel.kind === "walk" || panel.kind === "route" || panel.kind === "edit" || panel.kind === "lost") return;
    const m = event.target;
    const { x, y } = event.point;
    // Look a little around the finger first: pins are small.
    const pin = m.queryRenderedFeatures(
      [
        [x - 14, y - 14],
        [x + 14, y + 14],
      ],
      { layers: ["place-dots", "place-names"] },
    )[0];
    const place = pin && places.find((p) => p.id === pin.properties.id);
    if (place) return show(place);

    // In the flat plan, our real buildings are their own outlines.
    const shape = m.queryRenderedFeatures(event.point, { layers: ["flat-footprints"] })[0];
    const owner = shape && places.find((p) => p.id === shape.properties.placeId);
    if (owner) return show(owner);

    const building = m.queryRenderedFeatures(event.point, { layers: ["model-taps", "buildings-3d", "flat-buildings"] })[0]?.properties;
    if (!building) {
      // A few real buildings have no traced outline yet, so tapping close to their middle counts.
      const { lng, lat } = event.lngLat;
      const near = buildingModels.find(({ placeId, at }) => {
        const p = places.find((it) => it.id === placeId);
        return p && modelled.includes(placeId) && !outlines(p).length && metresBetween([lng, lat], at) < 22;
      });
      const found = near && places.find((p) => p.id === near.placeId);
      return found ? show(found) : open(NONE);
    }
    show(
      places.find((p) => outlines(p).includes(String(building.id))) ?? {
        id: `building-${building.id}`,
        name: "Unnamed building",
        category: "building",
        lng: Number(building.cx),
        lat: Number(building.cy),
        source: "unknown",
        buildingId: String(building.id),
      },
    );
  });

  useEffect(() => {
    let cancelled = false;
    let m: MapLibreMap | null = null;

    async function start() {
      if (!navigator.onLine && !(await hasOfflineMap())) return setTrouble("offline");
      // The map library is large, so it only downloads when this tab opens.
      const gl = await import("maplibre-gl");
      if (cancelled || !container.current) return;
      gl.setWorkerUrl("/maplibre-gl-worker.mjs");
      try {
        m = new gl.Map({
          container: container.current,
          style: campusStyle(isLight()),
          center: ESUT_CENTER,
          ...(settings.get().view === "2d" ? FLAT : TILTED),
          minZoom: 14,
          maxZoom: 21.5, // right up to a building, to see its windows and doors
          maxPitch: 70,
          maxBounds: ESUT_BOUNDS,
          attributionControl: { compact: true },
          canvasContextAttributes: { antialias: true }, // smooth edges on roofs and window frames
          fadeDuration: reducedMotion() ? 0 : 300,
        });
      } catch {
        return setTrouble("unsupported"); // very old phones without WebGL
      }
      const made = m;
      made.on("load", () => {
        if (cancelled) return;
        setReady({
          map: made,
          makeMarker(className) {
            const element = document.createElement("div");
            element.className = className;
            return new gl.Marker({ element, rotationAlignment: "map", pitchAlignment: "map" });
          },
        });
        // The map's light follows the real sun over Agbani, checked every five minutes.
        followSun(made, isLight());
        const sunClock = setInterval(() => (cancelled ? clearInterval(sunClock) : followSun(made, isLight())), 5 * 60_000);
        // Keep the credits folded into the (i) button so they don't cover the map.
        container.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        // Once the map has settled, quietly save the campus for use with no internet.
        made.once("idle", () => void saveOfflineMap().catch(() => {}));
      });
      made.on("click", (event) => tapped(event));
      // Pins are drawn on the phone the first time the map needs each one (lib/pins.ts).
      made.on("styleimagemissing", ({ id }: { id: string }) => {
        const group = id.startsWith("pin-") ? (id.slice(4) as Group) : null;
        if (group && group in groups && !made.hasImage(id)) made.addImage(id, pinImage(group), { pixelRatio: PIN_RATIO });
      });
    }

    start().catch(() => !cancelled && setTrouble("offline"));
    return () => {
      cancelled = true;
      m?.remove();
      gps.stop();
    };
  }, []);

  // Roads and paths, then our real 3D buildings, once the map itself is showing.
  useEffect(() => {
    if (!map) return;
    let gone = false;
    (map.getSource("shortcuts") as GeoJSONSource).setData(shortcutNames);
    (map.getSource("areas") as GeoJSONSource).setData(areaNames);
    loadNetwork()
      .then(({ file }) => {
        if (!gone) (map.getSource("ways") as GeoJSONSource).setData(waysOf(file));
      })
      .catch(() => {});
    import("@/lib/models")
      .then(({ modelLayer }) => {
        if (gone) return;
        models.current = modelLayer(buildingModels, (id) => {
          setModelled((list) => [...list, id]);
          // The flat map's outlines of our real buildings grow as each model arrives.
          (map.getSource("footprints") as GeoJSONSource | undefined)?.setData(models.current!.footprints());
        });
        map.addLayer(models.current, "model-taps");
        setModelsIn(true);
      })
      .catch(() => {}); // the plain blocks stay
    return () => {
      gone = true;
    };
  }, [map]);

  // If the student already allowed GPS, show where they are straight away.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((answer) => answer.state === "granted" && gps.start())
      .catch(() => {});
  }, []);

  // ---- Draw on the map ----

  useEffect(() => {
    if (!map) return;
    (map.getSource("places") as GeoJSONSource).setData(points(places));
    const floors = new Map(places.flatMap((p) => (p.buildingId && p.floors ? [[p.buildingId, p.floors]] : [])));
    map.setPaintProperty("buildings-3d", "fill-extrusion-height", buildingHeight(floors));
  }, [map, places]);

  // One chip filters the pins (here) and the list (SearchPanel) the same way.
  useEffect(() => {
    if (!map) return;
    for (const id of ["place-dots", "place-names"]) map.setFilter(id, pinFilter(group));
  }, [map, group]);

  // 3D or flat. The real buildings and trees are a separate layer that arrives later, so look again then.
  useEffect(() => {
    if (map) setLook(map, flat, isLight());
  }, [map, flat, modelsIn]);

  // Honest about crowding: when names are hidden because places sit close together, say how many.
  const countNames = useEffectEvent(() => {
    if (!map) return;
    const box = map.getBounds();
    const here = places.filter((p) => inGroup(p, group) && box.contains([p.lng, p.lat]));
    const shown = new Set(map.queryRenderedFeatures({ layers: ["place-names"] }).map((f) => String(f.properties.id)));
    setCrowd({ named: here.filter((p) => shown.has(p.id)).length, total: here.length });
  });
  useEffect(() => {
    if (!map) return;
    const count = () => countNames();
    map.on("idle", count);
    return () => {
      map.off("idle", count);
    };
  }, [map]);

  const litPlace = selected ?? (panel.kind === "route" ? trip?.to : undefined) ?? null;
  useEffect(() => {
    if (!map) return;
    const named = places.flatMap(outlines);
    const lit = litPlace ? outlines(litPlace) : [];
    map.setPaintProperty("buildings-3d", "fill-extrusion-color", buildingColour(isLight(), lit, named));
    map.setPaintProperty("flat-buildings", "fill-color", flatBuildingColour(isLight(), lit));
    map.setPaintProperty("flat-footprints", "fill-color", flatFootprintColour(isLight(), litPlace?.id ?? null));
  }, [map, places, litPlace]);

  // Hide the plain block wherever the real building stands, and make that building glow when chosen.
  useEffect(() => {
    if (!map) return;
    const real = places.filter((p) => modelled.includes(p.id)).flatMap(outlines);
    // Models that are not a named place (such as water tanks) say which plain blocks they replace.
    const extra = buildingModels.filter((m) => modelled.includes(m.placeId)).flatMap((m) => m.hides ?? []);
    map.setFilter("buildings-3d", blocksExcept([...real, ...extra]));
    map.setFilter("model-taps", onlyBuildings(real));
    // The flat plan draws our models' own outlines, so it hides the rough block under each one
    // that has an outline (a model that couldn't make one keeps its block).
    const drawn = new Set(models.current?.footprints().features.map((f) => f.properties.placeId));
    const underFootprints = [
      ...places.filter((p) => drawn.has(p.id)).flatMap(outlines),
      ...buildingModels.filter((m) => drawn.has(m.placeId)).flatMap((m) => m.hides ?? []),
    ];
    for (const id of ["flat-buildings", "flat-building-edges"]) map.setFilter(id, blocksExcept(underFootprints));
    models.current?.light(litPlace?.id ?? null);
  }, [map, places, modelled, litPlace]);

  const route = trip?.route ?? null;
  useEffect(() => {
    if (!map) return;
    const parts: ["line" | "hop", LngLat[]][] = route
      ? [["hop", route.before], ["line", route.line], ["hop", route.after]]
      : [];
    (map.getSource("route") as GeoJSONSource).setData(lines(parts));
    // See-through buildings, so they never hide the way.
    map.setPaintProperty("buildings-3d", "fill-extrusion-opacity", route ? 0.6 : 0.95);
  }, [map, route]);

  // A ring on the chosen place or destination, when it isn't a building that lights up.
  const ringAt = route ? route.steps[route.steps.length - 1].point : selected && !selected.buildingId ? placePoint(selected) : null;
  const [ringLng, ringLat] = ringAt ?? [null, null];
  useEffect(() => {
    if (!ready || ringLng === null || ringLat === null) return;
    const ring = ready.makeMarker("route-end").setLngLat([ringLng, ringLat]).addTo(ready.map);
    return () => {
      ring.remove();
    };
  }, [ready, ringLng, ringLat]);

  // The blue dot, its beam, and the circle of doubt around it.
  const hideMe = panel.kind === "walk" && panel.preview;
  useEffect(() => {
    if (!ready || hideMe) return;
    const dot = ready.makeMarker("me-dot");
    const source = ready.map.getSource("accuracy") as GeoJSONSource;
    let shown = false;
    const draw = () => {
      const { fix, facing } = gps.get();
      if (!fix) {
        dot.remove();
        shown = false;
        source.setData(lines([]));
        return;
      }
      dot.setLngLat(fix.at);
      if (facing !== null) {
        dot.getElement().dataset.facing = "true";
        dot.setRotation(facing);
      }
      if (!shown) dot.addTo(ready.map);
      shown = true;
      source.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [circle(fix.at, Math.min(fix.accuracy, 200))] },
      });
    };
    draw();
    const stop = gps.subscribe(draw);
    return () => {
      stop();
      dot.remove();
      // After the map itself is gone there is nothing left to clear.
      if (ready.map.getStyle()) source.setData(lines([]));
    };
  }, [ready, hideMe]);

  // ---- Moving the camera ----

  function flyTo(at: LngLat, zoom = 17.6) {
    if (!map) return;
    // On phones the sheet covers the bottom half, so aim for the space above it.
    const lift = window.innerWidth < 1024 ? -map.getContainer().clientHeight * 0.2 : 0;
    map.easeTo({ center: at, zoom: Math.max(map.getZoom(), zoom), offset: [0, lift], duration: 800 });
  }

  const focus = useEffectEvent((place: Place) => flyTo([place.lng, place.lat]));
  const selectedId = selected?.id;
  useEffect(() => {
    if (map && selectedId && selected) focus(selected);
    // Only when a different place is chosen, not on every redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedId]);

  function show(place: Place) {
    open({ kind: "place", place });
    if (place.source !== "unknown" && place.source !== "shared") rememberRecent(place.id);
  }

  async function locate() {
    setNotice(null);
    const fix = await gps.first();
    if (!fix) return setNotice(noGps());
    if (onCampus(fix.at)) return flyTo(fix.at, 17.8);
    setNotice(`You're ${formatDistance(metresBetween(fix.at, ESUT_CENTER))} from campus, so you're off this map.`);
  }

  // Picking a kind of place in the key. If none of them is in sight, move the map so they all are:
  // an empty map after a tap would look broken.
  function pickGroup(next: Group | null) {
    setGroup(next);
    if (!map || !next) return;
    const these = places.filter((p) => inGroup(p, next));
    const box = map.getBounds();
    if (!these.length || these.some((p) => box.contains([p.lng, p.lat]))) return;
    const lngs = these.map((p) => p.lng);
    const lats = these.map((p) => p.lat);
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: { top: 90, bottom: 220, left: 50, right: 50 }, maxZoom: 17.5, duration: reducedMotion() ? 0 : 900 },
    );
  }

  // The flat plan is read straight from above; the 3D map tilts so buildings stand up.
  function chooseLook(nextFlat: boolean) {
    setFlat(nextFlat);
    map?.easeTo({ pitch: nextFlat ? 0 : TILTED.pitch, bearing: nextFlat ? 0 : map.getBearing() || TILTED.bearing, duration: reducedMotion() ? 0 : 900 });
  }

  // Eye level, standing where the map is looking and facing the way it faces.
  function walkHere() {
    if (!map) return;
    const { lng, lat } = map.getCenter();
    setWalking({ at: [lng, lat], facing: (map.getBearing() + 360) % 360 });
  }

  // "Walk around campus" on the home screen links here as /map#walk: start in the middle of
  // campus, facing Hall B and Management Sciences.
  const walk = walking ?? (map && hash === "#walk" ? { at: ESUT_CENTER, facing: 125 } : null);

  function resetView() {
    map?.easeTo({ ...(flat ? FLAT : TILTED), center: ESUT_CENTER, duration: 900 });
  }

  // ---- Looking around a 3D building ----
  // One finger turns the camera around the building (left and right) and tilts it (up and
  // down); two fingers or the mouse wheel go closer. It turns slowly on its own until touched.
  const orbitPlace = orbit && selected?.id === orbit ? orbit : null;
  useEffect(() => {
    if (!map || !orbitPlace) return;
    const model = buildingModels.find((m) => m.placeId === orbitPlace);
    if (!model) return;
    const phone = window.innerWidth < 1024;
    const sheet = phone ? map.getContainer().clientHeight * 0.42 : 0;
    map.easeTo({ center: model.at, zoom: Math.max(18.6, map.getZoom()), pitch: 62, padding: { top: 0, bottom: sheet, left: 0, right: 0 }, duration: 900 });
    map.dragPan.disable();
    map.scrollZoom.enable({ around: "center" });
    map.touchZoomRotate.enable({ around: "center" });
    const box = map.getCanvasContainer();
    const fingers = new Map<number, { x: number; y: number }>();
    let spinning = true;
    let frame = 0;
    const spin = () => {
      if (spinning && !map.isMoving()) map.setBearing(map.getBearing() + 0.12);
      frame = requestAnimationFrame(spin);
    };
    const start = window.setTimeout(() => (frame = requestAnimationFrame(spin)), 1000);
    const down = (e: PointerEvent) => {
      spinning = false;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const move = (e: PointerEvent) => {
      const last = fingers.get(e.pointerId);
      if (!last || fingers.size !== 1) return;
      map.jumpTo({ bearing: map.getBearing() - (e.clientX - last.x) * 0.35, pitch: Math.min(70, Math.max(0, map.getPitch() - (e.clientY - last.y) * 0.25)) });
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const up = (e: PointerEvent) => fingers.delete(e.pointerId);
    box.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.clearTimeout(start);
      cancelAnimationFrame(frame);
      box.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      map.dragPan.enable();
      map.scrollZoom.enable(); // without options it zooms around the finger again
      map.touchZoomRotate.enable();
      map.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 400 });
    };
  }, [map, orbitPlace]);

  // ---- Directions ----

  async function plan(to: Place, from: Start, keepPanel = false) {
    const id = ++latestPlan.current; // if they ask for something else meanwhile, drop this answer
    setTrip({ to, from, route: null, problem: null });
    if (!keepPanel) open({ kind: "route" });
    const finish = (result: { route: Route } | { problem: string }) => {
      if (id !== latestPlan.current) return;
      setTrip({ to, from, route: null, problem: null, ...result });
      if ("route" in result) showWhole(result.route);
    };

    let start: LngLat;
    if (from === "me") {
      const fix = await gps.first();
      if (!fix) return finish({ problem: `${noGps()} You can choose a starting point instead.` });
      if (!onCampus(fix.at)) {
        const away = formatDistance(metresBetween(fix.at, ESUT_CENTER));
        return finish({ problem: `You're ${away} from campus. Choose a starting point on campus to see the way.` });
      }
      start = fix.at;
    } else start = from.at;

    try {
      const network = await loadNetwork();
      finish({ route: findRoute(network, start, placePoint(to), to.name) });
    } catch {
      finish({ problem: "The walking paths couldn't load. Check your internet and try again." });
    }
  }

  // "Got a class?" on the home screen links here as /map#to=<place id>: start the way there
  // from where the student stands, as if they had pressed Directions.
  const directionsFromLink = useEffectEvent((id: string) => {
    const place = places.find((p) => p.id === id);
    if (place) void plan(place, "me");
  });
  const linkTo = map && hash.startsWith("#to=") ? hash.slice(4) : null;
  useEffect(() => {
    if (!linkTo) return;
    let id = linkTo;
    try {
      id = decodeURIComponent(linkTo);
    } catch {
      return; // a broken link
    }
    const soon = window.setTimeout(() => directionsFromLink(id), 0); // after the map has drawn
    return () => window.clearTimeout(soon);
  }, [linkTo, places.length]);

  function showWhole(r: Route) {
    if (!map) return;
    const all = [...r.before, ...r.line, ...r.after];
    const lngs = all.map((p) => p[0]);
    const lats = all.map((p) => p[1]);
    const phone = window.innerWidth < 1024;
    const h = map.getContainer().clientHeight;
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      {
        padding: phone ? { top: 70, bottom: h * 0.62 + 10, left: 40, right: 40 } : { top: 60, bottom: 60, left: 440, right: 90 },
        maxZoom: 18,
        pitch: 0, // straight down: the whole way is easiest to read flat
        bearing: 0,
        duration: 900,
      },
    );
  }

  async function reroute(from: LngLat) {
    if (!trip) return;
    try {
      const next = findRoute(await loadNetwork(), from, placePoint(trip.to), trip.to.name);
      setTrip({ ...trip, route: next });
    } catch {
      // Keep the old line rather than show nothing.
    }
  }

  function endTrip() {
    latestPlan.current++;
    const to = trip?.to;
    setTrip(null);
    open(to ? { kind: "place", place: to } : NONE);
    map?.easeTo({ pitch: flat ? 0 : TILTED.pitch, duration: 600 });
  }

  function chooseSpot(choosingStart: boolean) {
    if (!map) return;
    const { lng, lat } = map.getCenter();
    const at: LngLat = [lng, lat];
    if (choosingStart && trip) return void plan(trip.to, { name: "Point on the map", at });
    open({
      kind: "edit",
      place: { id: "new", name: "", category: "other", lng, lat, source: "unknown" },
    });
  }

  const makeWalker = useCallback(() => ready!.makeMarker("me-dot"), [ready]);

  // Where a friend's invite leads: our own place when the link names one, else the shared spot.
  const meetPlace = (i: Invite): Place =>
    places.find((p) => p.id === i.placeId) ?? { id: `meet-${i.id}`, name: i.spot, category: "other", lng: i.at[0], lat: i.at[1], source: "shared" };
  const clear = panel.kind === "none" || panel.kind === "place";

  return (
    <div className="relative h-full w-full overflow-hidden bg-page">
      {/* Inline style because the map library's own CSS would override a class here. */}
      <div
        ref={container}
        style={{ position: "absolute", inset: 0 }}
        aria-label="Map of ESUT Agbani campus"
        role="region"
      />

      {/* Top of the map: search with the menu button, the chips, then any message. Nothing else. */}
      {clear || panel.kind === "route" || panel.kind === "walk" ? (
        <div
          className={`absolute inset-x-3 z-10 space-y-2 lg:right-auto lg:left-4 lg:w-96 ${
            // While walking, the turn card sits at the top, so the sharing bar goes under it.
            panel.kind === "walk" ? "top-32" : "top-[max(0.75rem,env(safe-area-inset-top))]"
          }`}
        >
          {clear ? (
            <div className="flex min-h-13 items-center rounded-full bg-surface shadow-xl ring-1 ring-line">
              <button type="button" onClick={() => setMenu(true)} aria-label="Open the map menu" aria-haspopup="dialog" className="grid size-13 shrink-0 place-items-center rounded-full text-ink active:bg-surface-raised">
                <Menu aria-hidden size={22} />
              </button>
              <button
                type="button"
                onClick={() => open({ kind: "search", query: "", choosingStart: false })}
                className="flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-r-full pr-5 text-left text-lg text-muted"
              >
                <Search aria-hidden size={20} className="text-sunrise-ink" />
                Search places
              </button>
            </div>
          ) : null}
          {sharing ? <SharingBar invite={sharing} /> : null}
          {panel.kind === "none" ? (
            <HostBar
              map={map}
              makeMarker={ready?.makeMarker ?? null}
              // The card sits at the top, so aim a little below the middle to keep the friend in sight.
              onShow={(at) => map?.easeTo({ center: at, zoom: Math.max(map.getZoom(), 17.6), offset: [0, map.getContainer().clientHeight * 0.12], duration: 800 })}
            />
          ) : null}
          {notice && clear ? (
            <p role="status" className="rounded-2xl bg-surface px-4 py-3 shadow-xl ring-1 ring-line">
              {notice}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Bottom of the map, where thumbs reach: "I'm lost" and "Show where I am", the key that is
          also the filter, and one honest line. The gaps between them still drag the map. */}
      {panel.kind === "none" && map ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-2 z-10 flex flex-col gap-2 lg:right-auto lg:left-4 lg:w-96">
          <div className="flex items-end justify-between">
            {/* The big friendly way out for a student who doesn't know where they are.
                Enyioma's "lost" drawing goes here once the final artwork exists. */}
            <button
              type="button"
              onClick={() => open({ kind: "lost" })}
              className="press pointer-events-auto flex min-h-12 items-center gap-2 rounded-full bg-sunrise px-5 font-semibold text-on-sunrise shadow-lg"
            >
              <CircleHelp aria-hidden size={20} />
              I&apos;m lost
            </button>
            <div className="pointer-events-auto">
              <MapButton onClick={locate} label="Show where I am" busy={here.status === "asking"}>
                <LocateFixed aria-hidden size={22} className={me ? "text-sunrise-ink" : ""} />
              </MapButton>
            </div>
          </div>
          <PlaceKey group={group} onGroup={pickGroup} className="pointer-events-auto" />
          {/* Honest label: nobody on our team has checked this map yet. It also says when a kind
              of place is picked, or when names are hidden because places are crowded. Opens the list. */}
          <button
            type="button"
            onClick={() => open({ kind: "search", query: "", choosingStart: false })}
            className="pointer-events-auto flex min-h-10 max-w-[calc(100%-2.25rem)] items-center gap-2 self-start rounded-2xl bg-page/90 px-3 py-1 text-left text-sm font-semibold"
          >
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-sunrise" />
            <span>
              {group
                ? `Draft map · Only ${groups[group].label.toLowerCase()} shown. Tap ${pinLook[group].short} again for all`
                : crowd && crowd.total > crowd.named
                  ? `Draft map · ${crowd.named} of ${crowd.total} names shown. Zoom in, or tap for the list`
                  : "Draft map, not yet checked on foot"}
            </span>
          </button>
        </div>
      ) : null}

      <SideMenu
        open={menu}
        flat={flat}
        meetNote={hosting ? "A meet-up is on" : null}
        onLook={chooseLook}
        onMeet={() => open({ kind: "meet", spot: null })}
        onWalk={walkHere}
        onSaved={() => open({ kind: "search", query: "", choosingStart: false })}
        onCentre={resetView}
        onReport={() => open({ kind: "pick", choosingStart: false })}
        onClose={() => setMenu(false)}
      />

      {panel.kind === "meet" ? (
        <MeetPanel
          places={places}
          spot={panel.spot}
          onSpot={(spot) => open({ kind: "meet", spot })}
          onPickOnMap={() => open({ kind: "pick", choosingStart: false, forMeet: true })}
          onSent={() => open(NONE)}
          onArea={onCampus}
          onClose={() => open(NONE)}
        />
      ) : null}

      {panel.kind === "invite" ? (
        <InviteSheet
          invite={panel.invite}
          onComing={() => {
            stopSharing(); // one meet-up at a time
            walkingMeet.set(panel.invite);
            void plan(meetPlace(panel.invite), "me");
          }}
          onJustWay={() => void plan(meetPlace(panel.invite), "me")}
          onClose={() => open(NONE)}
        />
      ) : null}

      {panel.kind === "lost" ? (
        <LostPanel
          places={places}
          onArea={onCampus}
          onFound={(at) => flyTo(at, 18)}
          onShow={show}
          onDirections={(place) => void plan(place, "me")}
          onClose={() => open(NONE)}
        />
      ) : null}

      {panel.kind === "search" ? (
        <SearchPanel
          key={panel.query}
          places={places}
          me={me}
          start={panel.query}
          choosingStart={panel.choosingStart}
          group={group}
          onGroup={pickGroup}
          onPick={(place) => {
            if (panel.choosingStart && trip) void plan(trip.to, { name: place.name, at: placePoint(place) });
            else show(place);
          }}
          onMe={() => trip && void plan(trip.to, "me")}
          onMap={() => open({ kind: "pick", choosingStart: panel.choosingStart })}
          onClose={() => open(panel.choosingStart ? { kind: "route" } : NONE)}
        />
      ) : null}

      {panel.kind === "pick" ? (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <span className="route-end" />
          </div>
          <div className="absolute inset-x-0 bottom-0 z-20 rounded-t-3xl bg-page px-5 py-5 shadow-2xl ring-1 ring-line lg:right-auto lg:bottom-4 lg:left-4 lg:w-96 lg:rounded-3xl">
            <p className="font-semibold">Move the map until the ring is on the right spot.</p>
            <div className="mt-4 flex gap-2">
              <Button
                look="main"
                className="flex-1"
                onClick={() => {
                  const c = map?.getCenter();
                  if (panel.forMeet) return c && open({ kind: "meet", spot: { name: "A spot on the map", at: [c.lng, c.lat] } });
                  chooseSpot(panel.choosingStart);
                }}
              >
                {panel.forMeet ? "Meet here" : panel.choosingStart ? "Start from here" : "Add a place here"}
              </Button>
              <Button onClick={() => open(panel.forMeet ? { kind: "meet", spot: null } : panel.choosingStart ? { kind: "route" } : NONE)}>Cancel</Button>
            </div>
            {!panel.choosingStart && !panel.forMeet ? (
              <Button
                className="mt-2 w-full"
                onClick={() => {
                  const c = map?.getCenter();
                  if (c) open({ kind: "report", at: [c.lng, c.lat] });
                }}
              >
                <Flag aria-hidden size={18} /> Report a mistake here
              </Button>
            ) : null}
          </div>
        </>
      ) : null}

      {panel.kind === "place" ? (
        <PlaceSheet
          key={panel.place.id}
          place={panel.place}
          me={me}
          onDirections={() => void plan(panel.place, "me")}
          onLookAround={buildingModels.some((m) => m.placeId === panel.place.id) ? () => setOrbit(panel.place.id) : undefined}
          onEdit={() => open({ kind: "edit", place: panel.place })}
          onReport={() =>
            open({
              kind: "report",
              at: placePoint(panel.place),
              placeId: panel.place.source === "unknown" ? undefined : panel.place.id,
              placeName: panel.place.source === "unknown" ? undefined : panel.place.name,
            })
          }
          onClose={() => open(NONE)}
        />
      ) : null}

      {panel.kind === "report" ? (
        <ReportForm at={panel.at} placeId={panel.placeId} placeName={panel.placeName} onClose={() => open(NONE)} />
      ) : null}

      {panel.kind === "edit" ? (
        <PlaceForm
          key={panel.place.id}
          place={panel.place}
          onSaved={(place) => open(place ? { kind: "place", place } : NONE)}
          onClose={() => open(NONE)}
        />
      ) : null}

      {panel.kind === "route" && trip ? (
        <RoutePanel
          from={trip.from === "me" ? "My location" : trip.from.name}
          to={trip.to.name}
          route={trip.route}
          problem={trip.problem}
          canStart={trip.from === "me"}
          onChangeStart={() => open({ kind: "search", query: "", choosingStart: true })}
          onStart={() => open({ kind: "walk", preview: false })}
          onPreview={() => open({ kind: "walk", preview: true })}
          onClose={endTrip}
        />
      ) : null}

      {panel.kind === "walk" && ready && trip?.route ? (
        <Walk
          map={ready.map}
          makeMarker={makeWalker}
          route={trip.route}
          destination={trip.to.name}
          preview={panel.preview}
          onReroute={(from) => void reroute(from)}
          onEnd={endTrip}
        />
      ) : null}

      {!ready ? (
        <div className="absolute inset-0 grid place-items-center bg-page/80 px-8 text-center">
          <p role="status" className="max-w-[30ch] text-lg text-muted">
            {trouble === null && "Loading the campus map…"}
            {trouble === "offline" &&
              "The map needs internet the first time. After that it's saved on your phone. The rest of the app works offline."}
            {trouble === "unsupported" && "This phone can't show the 3D map. A simpler map for older phones is planned."}
          </p>
        </div>
      ) : null}
      {walk ? (
        <WalkView
          start={walk}
          models={buildingModels}
          hidden={[
            ...places.filter((p) => buildingModels.some((m) => m.placeId === p.id)).flatMap(outlines),
            ...buildingModels.flatMap((m) => m.hides ?? []),
          ]}
          labels={buildingModels.flatMap((m, i) => {
            const place = places.find((p) => p.id === m.placeId);
            const first = buildingModels.findIndex((it) => it.placeId === m.placeId) === i; // one name per building
            return place && first ? [{ name: place.name, at: m.at }] : [];
          })}
          campusCentre={ESUT_CENTER}
          onClose={() => {
            clearHash();
            setWalking(null);
          }}
        />
      ) : null}
    </div>
  );
}

function noGps(): string {
  return gps.get().status === "denied"
    ? "Location is turned off for this app. Allow it in your browser's site settings."
    : "Your phone couldn't find where you are. Check that location is on, and try again outside.";
}

function MapButton({
  onClick,
  label,
  busy = false,
  children,
}: {
  onClick: () => void;
  label: string;
  busy?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-busy={busy}
      title={label}
      className={`grid size-12 place-items-center rounded-full bg-surface text-ink shadow-lg ring-1 ring-line active:bg-surface-raised ${busy ? "animate-pulse" : ""}`}
    >
      {children}
    </button>
  );
}
