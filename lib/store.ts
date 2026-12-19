// Things the app remembers on this phone (settings, saved places, timetable...).
// Nothing here is ever sent anywhere. It lives in the browser's "localStorage".
import { useSyncExternalStore } from "react";

export type Store<T> = {
  get: () => T;
  set: (next: T | ((old: T) => T)) => void;
  use: () => T; // for components: re-draws them when the value changes
};

export function createStore<T>(key: string, start: T): Store<T> {
  const event = `store:${key}`;
  // Remember the last text we read, so an unchanged value gives back the same object.
  let lastText: string | null = null;
  let lastValue = start;

  function get(): T {
    let text: string | null = null;
    try {
      text = localStorage.getItem(key);
    } catch {
      return lastValue; // storage blocked (some private windows)
    }
    if (text === lastText) return lastValue;
    lastText = text;
    try {
      const saved = text === null ? null : JSON.parse(text);
      if (saved === null) lastValue = start;
      else if (Array.isArray(start)) lastValue = Array.isArray(saved) ? (saved as T) : start;
      else if (typeof start === "object") lastValue = { ...start, ...saved }; // new settings get their default
      else lastValue = saved;
    } catch {
      lastValue = start;
    }
    return lastValue;
  }

  function set(next: T | ((old: T) => T)) {
    const value = typeof next === "function" ? (next as (old: T) => T)(get()) : next;
    const text = JSON.stringify(value);
    try {
      localStorage.setItem(key, text);
    } catch {
      // Storage is full or blocked: keep the change until the app closes.
    }
    lastText = text;
    lastValue = value;
    window.dispatchEvent(new Event(event));
  }

  function subscribe(onChange: () => void) {
    window.addEventListener(event, onChange);
    window.addEventListener("storage", onChange); // changed in another tab
    return () => {
      window.removeEventListener(event, onChange);
      window.removeEventListener("storage", onChange);
    };
  }

  return { get, set, use: () => useSyncExternalStore(subscribe, get, () => start) };
}

// Deletes everything the student added, on every page. Only the light/dark choice stays.
export function eraseEverything() {
  for (const key of Object.keys(localStorage)) {
    if (key === "theme") continue;
    localStorage.removeItem(key);
    window.dispatchEvent(new Event(`store:${key}`));
  }
}

// A value that only exists in the browser (like today's date): `server` is used until then.
const never = () => () => {};
export function useBrowserValue<T extends string | number | boolean>(read: () => T, server: T): T {
  return useSyncExternalStore(never, read, () => server);
}
