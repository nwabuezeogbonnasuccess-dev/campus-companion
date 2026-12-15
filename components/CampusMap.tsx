"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { Box, Compass, Square } from "lucide-react";
import { campusStyle, ESUT_BOUNDS, ESUT_CENTER } from "@/lib/map-style";

const TILTED = { pitch: 60, bearing: -20, zoom: 17.1 };
const FLAT = { pitch: 0, bearing: 0, zoom: 16.7 };

type Status = "loading" | "ready" | "offline" | "unsupported";

// The interactive campus map. Drag to move, pinch to zoom,
// two fingers (or right-drag) to tilt and turn.
export function CampusMap() {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [tilted, setTilted] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;

    async function start() {
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }
      // The map library is large, so it only downloads when this tab opens.
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !container.current) return;
      maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        map = new maplibregl.Map({
          container: container.current,
          style: campusStyle,
          center: ESUT_CENTER,
          ...TILTED,
          minZoom: 14,
          maxZoom: 19.5,
          maxPitch: 70,
          maxBounds: ESUT_BOUNDS,
          attributionControl: { compact: true },
          fadeDuration: reduceMotion ? 0 : 300,
        });
      } catch {
        setStatus("unsupported"); // very old phones without WebGL
        return;
      }
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true, showZoom: false }), "top-right");
      map.addControl(
        new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }),
        "top-right",
      );
      map.on("load", () => {
        if (cancelled) return;
        setStatus("ready");
        // Keep the credits folded into the (i) button so they don't cover the map.
        container.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
      });
      map.on("pitchend", () => map && setTilted(map.getPitch() > 10));
    }

    start();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  function toggleView() {
    const map = mapRef.current;
    if (!map) return;
    const next = !tilted;
    setTilted(next);
    map.easeTo({ ...(next ? TILTED : FLAT), center: map.getCenter(), duration: 900 });
  }

  function resetView() {
    mapRef.current?.easeTo({ ...(tilted ? TILTED : FLAT), center: ESUT_CENTER, duration: 900 });
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-page">
      {/* Inline style because the map library's own CSS would override a class here. */}
      <div ref={container} style={{ position: "absolute", inset: 0 }} aria-label="Map of ESUT Agbani campus" role="region" />

      {/* Honest label: this map is OpenStreetMap data nobody on our team has checked yet. */}
      <p className="pointer-events-none absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 flex items-center gap-2 rounded-full bg-page/90 px-3.5 py-2 text-sm font-semibold shadow-lg backdrop-blur">
        <span aria-hidden className="size-2 rounded-full bg-sunrise" />
        Draft map, not yet checked on foot
      </p>

      <div className="absolute bottom-12 left-3 flex flex-col gap-2">
        <MapButton onClick={toggleView} label={tilted ? "Switch to flat map" : "Switch to 3D map"}>
          {tilted ? <Square aria-hidden size={20} /> : <Box aria-hidden size={20} />}
          <span>{tilted ? "2D" : "3D"}</span>
        </MapButton>
        <MapButton onClick={resetView} label="Back to campus centre">
          <Compass aria-hidden size={20} />
          <span>Campus</span>
        </MapButton>
      </div>

      {status !== "ready" ? (
        <div className="absolute inset-0 grid place-items-center bg-page/80 px-8 text-center">
          <p className="max-w-[30ch] text-lg text-muted">
            {status === "loading" && "Loading the campus map…"}
            {status === "offline" &&
              "The map needs internet for now. Saving it for offline use comes with the full map. The rest of the app works offline."}
            {status === "unsupported" && "This phone can't show the 3D map. A simpler map for older phones is planned."}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function MapButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex min-h-12 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold text-ink shadow-lg ring-1 ring-line active:bg-surface-raised"
    >
      {children}
    </button>
  );
}
