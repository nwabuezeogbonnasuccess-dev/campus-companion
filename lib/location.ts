// Where the phone is. One shared watcher for the whole app.
// The position is only used on this phone. It is never saved or sent anywhere.
import { useSyncExternalStore } from "react";
import type { LngLat } from "@/lib/geo";

export type Fix = { at: LngLat; accuracy: number }; // accuracy: metres it could be wrong by
export type LocationState = {
  status: "off" | "asking" | "on" | "denied" | "unavailable";
  fix: Fix | null;
  facing: number | null; // compass direction the phone points, if it has a compass
};

const OFF: LocationState = { status: "off", fix: null, facing: null };
let state = OFF;
let watch: number | null = null;
const listeners = new Set<() => void>();

function update(next: Partial<LocationState>) {
  state = { ...state, ...next };
  for (const tell of listeners) tell();
}

// The compass fires many times a second, so only pass on real changes.
function onCompass(event: Event) {
  const e = event as DeviceOrientationEvent & { webkitCompassHeading?: number };
  const facing = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
  if (facing === null) return;
  const moved = state.facing === null ? 360 : Math.abs(((facing - state.facing + 540) % 360) - 180);
  if (moved > 6) update({ facing });
}

function startCompass() {
  if (typeof DeviceOrientationEvent === "undefined") return;
  // iPhones ask the student first; Android doesn't.
  const iphone = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (iphone.requestPermission) {
    iphone
      .requestPermission()
      .then((answer) => answer === "granted" && window.addEventListener("deviceorientation", onCompass))
      .catch(() => {}); // no compass: the dot simply has no beam
  } else {
    window.addEventListener("deviceorientationabsolute", onCompass);
  }
}

function start() {
  if (watch !== null) return;
  if (!("geolocation" in navigator)) return update({ status: "unavailable" });
  update({ status: "asking" });
  watch = navigator.geolocation.watchPosition(
    ({ coords }) =>
      update({ status: "on", fix: { at: [coords.longitude, coords.latitude], accuracy: coords.accuracy } }),
    (error) => {
      if (error.code === error.PERMISSION_DENIED) {
        stop();
        update({ status: "denied" });
      } else if (!state.fix) update({ status: "unavailable" }); // still trying: a later fix turns it on
    },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 20_000 },
  );
  startCompass();
}

function stop() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
  window.removeEventListener("deviceorientation", onCompass);
  window.removeEventListener("deviceorientationabsolute", onCompass);
  update(OFF);
}

const get = () => state;
function subscribe(tell: () => void) {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}

// Turns GPS on if needed and waits for the first position, or for a clear "no".
function first(): Promise<Fix | null> {
  if (state.status === "unavailable") stop(); // give it a fresh try
  start();
  return new Promise((resolve) => {
    let done = () => {};
    const check = () => {
      if (state.fix) resolve(state.fix);
      else if (state.status === "asking") return;
      else resolve(null);
      done();
    };
    done = subscribe(check);
    check();
  });
}

export const gps = { get, subscribe, start, stop, first };
export const useGps = () => useSyncExternalStore(subscribe, get, () => OFF);
