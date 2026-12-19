// Where the phone is. One shared watcher for the whole app.
// The position is only used on this phone. It is never saved or sent anywhere.
import { useSyncExternalStore } from "react";
import type { LngLat } from "@/lib/geo";
import { createMotion } from "@/lib/motion";
import { createSteady } from "@/lib/steady";

export type Fix = { at: LngLat; accuracy: number }; // accuracy: metres it could be wrong by
export type LocationState = {
  status: "off" | "asking" | "on" | "denied" | "unavailable";
  fix: Fix | null;
  facing: number | null; // compass direction the phone points, if it has a compass
};

const OFF: LocationState = { status: "off", fix: null, facing: null };
let state = OFF;
let watch: number | null = null;
let steady = createSteady();
let motion = createMotion();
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
  if (state.facing === null) return update({ facing });
  const turn = ((facing - state.facing + 540) % 360) - 180;
  // A compass trembles in the hand: ignore small shakes, and follow big turns smoothly.
  if (Math.abs(turn) > 10) update({ facing: (state.facing + turn * 0.35 + 360) % 360 });
}

// Tells standing from walking, so the dot can lock in place (see lib/motion.ts).
function onMotion({ accelerationIncludingGravity: a, timeStamp }: DeviceMotionEvent) {
  if (a?.x == null || a.y == null || a.z == null) return;
  motion.read(Math.hypot(a.x, a.y, a.z), timeStamp);
}

function startSensors() {
  if (typeof DeviceOrientationEvent === "undefined") return;
  // iPhones ask the student first; Android doesn't.
  const iphone = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (iphone.requestPermission) {
    iphone
      .requestPermission()
      .then((answer) => {
        if (answer !== "granted" || watch === null) return;
        window.addEventListener("deviceorientation", onCompass);
        window.addEventListener("devicemotion", onMotion);
      })
      .catch(() => {}); // no sensors: the dot has no beam, and steadies itself from GPS alone
  } else {
    window.addEventListener("deviceorientationabsolute", onCompass);
    window.addEventListener("devicemotion", onMotion);
  }
}

function start() {
  if (watch !== null) return;
  if (!("geolocation" in navigator)) return update({ status: "unavailable" });
  update({ status: "asking" });
  watch = navigator.geolocation.watchPosition(
    ({ coords, timestamp }) => {
      const fix = steady({
        at: [coords.longitude, coords.latitude],
        accuracy: coords.accuracy,
        time: timestamp,
        speed: coords.speed,
        moving: motion.moving(),
      });
      if (fix !== state.fix || state.status !== "on") update({ status: "on", fix });
    },
    (error) => {
      if (error.code === error.PERMISSION_DENIED) {
        stop();
        update({ status: "denied" });
      } else if (!state.fix) update({ status: "unavailable" }); // still trying: a later fix turns it on
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
  );
  startSensors();
}

function stop() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
  steady = createSteady();
  motion = createMotion();
  window.removeEventListener("devicemotion", onMotion);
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

// Turns GPS on if needed and waits for a position, or for a clear "no".
// The first reading is often poor, so allow a few seconds for a better one.
const GOOD_M = 25;
const WAIT_MS = 7000;
function first(): Promise<Fix | null> {
  if (state.status === "unavailable") stop(); // give it a fresh try
  start();
  return new Promise((resolve) => {
    let late = false;
    let leave = () => {};
    const finish = (fix: Fix | null) => {
      leave();
      resolve(fix);
    };
    const check = () => {
      const { fix, status } = state;
      if (fix && (late || fix.accuracy <= GOOD_M)) finish(fix);
      else if (!fix && status !== "asking") finish(null);
    };
    const timer = setTimeout(() => {
      late = true;
      check();
    }, WAIT_MS);
    const unsubscribe = subscribe(check);
    leave = () => {
      clearTimeout(timer);
      unsubscribe();
    };
    check();
  });
}

export const gps = { get, subscribe, start, stop, first };
export const useGps = () => useSyncExternalStore(subscribe, get, () => OFF);
