// Every place the app knows, from three sources:
//   "team"  content/places.ts, written by our team
//   "osm"   public/data/osm-places.json, pulled daily from OpenStreetMap
//   "mine"  places this student added, kept on their own phone
import { useEffect, useState } from "react";
import { teamPlaces } from "@/content/places";
import { createStore } from "@/lib/store";
import type { LngLat } from "@/lib/geo";

export const categories = {
  faculty: "Faculties and departments",
  lecture: "Lecture halls",
  office: "Offices",
  study: "Library and study",
  hostel: "Hostels",
  food: "Food",
  printing: "Printing and photocopying",
  books: "Textbooks and school books",
  laundry: "Laundry",
  shopping: "Groceries and essentials",
  transport: "Transport and keke points",
  money: "Cash: ATMs and POS",
  repairs: "Phone and laptop repairs",
  health: "Health",
  worship: "Worship",
  sport: "Sports",
  gate: "Gates",
  building: "Other buildings",
  other: "Everything else",
} as const;
export type Category = keyof typeof categories;

// The few big groups shown as chips on the map. Every category belongs to exactly one,
// so one tap filters the pins and the list the same way.
export const groups = {
  academic: { label: "Academic", kinds: ["faculty", "lecture", "office", "study"] },
  hostel: { label: "Hostels", kinds: ["hostel"] },
  gate: { label: "Gates", kinds: ["gate"] },
  shops: { label: "Food and shops", kinds: ["food", "shopping", "books", "printing", "laundry", "money", "repairs"] },
  facilities: { label: "Facilities", kinds: ["health", "worship", "sport", "transport", "building", "other"] },
} as const satisfies Record<string, { label: string; kinds: readonly Category[] }>;
export type Group = keyof typeof groups;

export const groupOf = (c: Category): Group =>
  (Object.keys(groups) as Group[]).find((g) => (groups[g].kinds as readonly Category[]).includes(c)) ?? "facilities";

export const inGroup = (p: Place, g: Group | null) => g === null || groupOf(p.category) === g;

// The groups shown on the Services tab.
export const serviceCategories: Category[] = [
  "food", "books", "printing", "laundry", "shopping", "transport", "money", "repairs", "health",
];

export type Place = {
  id: string;
  name: string;
  category: Category;
  lng: number;
  lat: number;
  // unknown = a building nobody has named yet; shared = opened from someone's link
  source: "team" | "osm" | "mine" | "unknown" | "shared";
  buildingId?: string; // the building it is in, so the map can light it up
  buildingParts?: string[]; // the map draws some big buildings as several pieces: the other pieces
  replaces?: string; // the id of an OpenStreetMap place this entry stands in for
  otherNames?: string[]; // nicknames and short forms students use
  searchWords?: string[]; // extra words that find it in search, never shown
  about?: string;
  partOf?: string; // the bigger group it belongs to, such as "FANS"
  departments?: string[]; // official department names, from esut.edu.ng
  tips?: string[]; // "Good to know": short, practical, and only what our team has confirmed
  floors?: number;
  hours?: string;
  price?: string;
  phone?: string;
  entrance?: LngLat; // directions end here instead of the middle of the building
  checked?: string; // the date someone on our team confirmed it on foot
};

const RECENT_LIMIT = 6;
export const myPlaces = createStore<Place[]>("my-places", []);
export const savedIds = createStore<string[]>("saved-places", []);
export const recentIds = createStore<string[]>("recent-places", []);

export function rememberRecent(id: string) {
  recentIds.set((old) => [id, ...old.filter((x) => x !== id)].slice(0, RECENT_LIMIT));
}
export function toggleSaved(id: string) {
  savedIds.set((old) => (old.includes(id) ? old.filter((x) => x !== id) : [id, ...old]));
}

let osmPlaces: Promise<Place[]> | null = null;
function loadOsmPlaces(): Promise<Place[]> {
  osmPlaces ??= fetch("/data/osm-places.json")
    .then((res) => (res.ok ? res.json() : []))
    .then((list: Omit<Place, "source">[]) => list.map((p) => ({ ...p, source: "osm" as const })))
    .catch(() => {
      osmPlaces = null;
      return [];
    });
  return osmPlaces;
}

// All places together. The same building described twice is shown once:
// the student's own note first, then our team's entry, then OpenStreetMap.
export function mergePlaces(mine: Place[], team: Place[], osm: Place[]): Place[] {
  const used = new Set<string>();
  const replaced = new Set(team.map((p) => p.replaces));
  const out: Place[] = [];
  for (const p of [...mine, ...team, ...osm]) {
    if (p.source === "osm" && replaced.has(p.id)) continue;
    if (p.buildingId && p.category !== "food" && used.has(p.buildingId)) continue;
    if (p.buildingId) used.add(p.buildingId);
    out.push(p);
  }
  return out;
}

export function usePlaces(): Place[] {
  const mine = myPlaces.use();
  const [osm, setOsm] = useState<Place[]>([]);
  useEffect(() => {
    let gone = false;
    loadOsmPlaces().then((list) => !gone && setOsm(list));
    return () => {
      gone = true;
    };
  }, []);
  return mergePlaces(mine, teamPlaces, osm);
}

// Every outline on the map that belongs to a place.
export const outlines = (p: Place): string[] => [...(p.buildingId ? [p.buildingId] : []), ...(p.buildingParts ?? [])];

export const placePoint = (p: Place): LngLat => p.entrance ?? [p.lng, p.lat];

// The address that opens the map on a place. Uses # so it also works with no internet.
export const placeLink = (p: Place) => `/map#place=${encodeURIComponent(p.id)}`;

// The same, for sending to someone else. Their phone doesn't have your own places,
// so those links carry the spot and its name.
export const shareLink = (p: Place) =>
  p.source === "team" || p.source === "osm"
    ? placeLink(p)
    : `/map#at=${p.lng.toFixed(6)},${p.lat.toFixed(6)},${encodeURIComponent(p.name)}`;
