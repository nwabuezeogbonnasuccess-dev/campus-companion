// Real ESUT buildings we have modelled in 3D from the founder's own photos and videos.
// The map draws these instead of the plain block. To add one: put its .glb file in
// public/models and add a line here. Each model's middle sits on `at`; `turn` is how
// many degrees it is turned anticlockwise, so that its sides line up with the real walls.
import type { LngLat } from "@/lib/geo";

export type BuildingModel = {
  placeId: string; // the place in content/places.ts; its outlines are hidden once the model is drawn
  file: string;
  at: LngLat;
  turn: number;
  coat?: Coat;
  hides?: string[]; // plain blocks this model replaces, for models that are not a named place
};

// Six faculties were built from one design, so they share one file and each gets its own
// paint and sign here. A phone downloads that design only once.
export type Coat = {
  wall: string;
  entrance: string;
  band: string; // the strip along the roof edge
  roof: string;
  hexRoof: string; // the low six-sided block
  sign: { lines: string[]; board: string; ink: string };
};

const FACULTY = "/models/faculty.glb";

export const buildingModels: BuildingModel[] = [
  { placeId: "hall-b", file: "/models/hall-b.glb", at: [7.539523, 6.305044], turn: -43 },
  { placeId: "management-sciences-a", file: "/models/management-a.glb", at: [7.539895, 6.304415], turn: -45 },
  { placeId: "water-tanks-hall-c", file: "/models/tanks.glb", at: [7.536978, 6.305585], turn: 20.6, hides: ["ai/7.53699,6.30564"] },
  { placeId: "hall-a", file: "/models/hall-a.glb", at: [7.538772, 6.30768], turn: 104 },
  { placeId: "gst-complex", file: "/models/gst.glb", at: [7.537629, 6.304906], turn: -29 },
  { placeId: "mass-communication", file: "/models/masscomm.glb", at: [7.537992, 6.305226], turn: -71 },
  { placeId: "hall-c", file: "/models/hallc.glb", at: [7.537304, 6.30618], turn: -63 },
  { placeId: "moot-court", file: "/models/moot.glb", at: [7.535888, 6.306883], turn: 90 },
  // PG school (video 125011, 22 Dec): the satellite outline turned 40 degrees, so turn it back
  { placeId: "pg-school", file: "/models/pg-school.glb", at: [7.536609, 6.312063], turn: -40 },
  // Lady Justice statue in the drive in front of Law: the spot measured for the moot court model from video 121400; look from the founder's picture, 22 Dec
  { placeId: "law", file: "/models/lady-justice.glb", at: [7.536176, 6.306733], turn: 180 },
  { placeId: "julius-onah", file: "/models/onah.glb", at: [7.536722, 6.307772], turn: -90 },
  { placeId: "peter-mbah", file: "/models/mbah.glb", at: [7.539414, 6.30358], turn: 0 },
  { placeId: "environmental-annex", file: "/models/annex.glb", at: [7.539414, 6.306795], turn: 93 },
  { placeId: "library", file: "/models/library.glb", at: [7.538249, 6.30449], turn: 180 },
  { placeId: "bookshop", file: "/models/bookshop.glb", at: [7.537034, 6.304165], turn: 53 },
  // MTN Stand (videos of 20 Dec, 18:04 and 18:07; 21 Dec 12:03 at 1:22): the founder says the small plain
  // blocks here are the stalls, so each stall stands on one and hides it. They face the road on their east
  // side; south to north: teal stall, MTN kiosk, Airtel booth, white poster stall. Which stall is on which
  // block follows the order in the videos. A fifth block behind them is not matched yet and stays plain.
  { placeId: "network-stands", file: "/models/teal-stall.glb", at: [7.535427, 6.306163], turn: -79, hides: ["ai/7.53543,6.30616"] },
  { placeId: "network-stands", file: "/models/mtn-kiosk.glb", at: [7.535545, 6.306236], turn: -79, hides: ["ai/7.53555,6.30624"] },
  { placeId: "network-stands", file: "/models/airtel-booth.glb", at: [7.535509, 6.306305], turn: -79, hides: ["ai/7.53551,6.30631"] },
  { placeId: "network-stands", file: "/models/white-stall.glb", at: [7.535505, 6.30642], turn: -79, hides: ["ai/7.53551,6.30642"] },
  // FANS field (video of 21 Dec, 12:48): bare red earth, the pitch runs east to west (the founder, 22 Dec):
  // one plain white goal by the road on the west side, the other at the far east side. No nets.
  { placeId: "fans-field", file: "/models/goal.glb", at: [7.538575, 6.309523], turn: 90 },
  { placeId: "fans-field", file: "/models/goal.glb", at: [7.539416, 6.30946], turn: 90 },
  // 24 Dec 2026: buildings filmed on 21 Dec, built from the videos on the rough building outlines. Fronts face the
  // road each was filmed from. Sides that were not filmed are kept plain. Middle Gate is being built, so it is shown half done.
  { placeId: "fidelity-bank", file: "/models/fidelity.glb", at: [7.536777, 6.304356], turn: -135 },
  { placeId: "access-bank", file: "/models/access.glb", at: [7.536247, 6.304797], turn: 135 },
  { placeId: "upmfb", file: "/models/upmfb.glb", at: [7.537061, 6.305085], turn: -45 },
  { placeId: "alumni-centre", file: "/models/alumni.glb", at: [7.53581, 6.305067], turn: 101 },
  { placeId: "entrepreneurship", file: "/models/entrepreneurship.glb", at: [7.537368, 6.309999], turn: -130 },
  { placeId: "middle-gate", file: "/models/middle-gate.glb", at: [7.535917, 6.312049], turn: 50 },
  {
    placeId: "management-sciences-b", file: FACULTY, at: [7.538467, 6.305555], turn: 180.8,
    coat: { wall: "#dd9384", entrance: "#dd9384", band: "#e9dfc9", roof: "#e2dfd3", hexRoof: "#e2dfd3", sign: { lines: ["FACULTY OF MANAGEMENT", "SCIENCES BLOCK B"], board: "#dd9384", ink: "#2b2422" } },
  },
  // Block B has a peaked porch over its entrance, like Block A (photo of 21 Dec, 11:54). It is a small
  // file of its own, placed exactly like the building and painted with the same coat.
  {
    placeId: "management-sciences-b", file: "/models/porch-b.glb", at: [7.538467, 6.305555], turn: 180.8,
    coat: { wall: "#dd9384", entrance: "#dd9384", band: "#e9dfc9", roof: "#e2dfd3", hexRoof: "#e2dfd3", sign: { lines: ["FACULTY OF MANAGEMENT", "SCIENCES BLOCK B"], board: "#dd9384", ink: "#2b2422" } },
  },
  {
    placeId: "social-sciences", file: FACULTY, at: [7.536367, 6.306057], turn: 181.0,
    coat: { wall: "#dba38f", entrance: "#dba38f", band: "#d9cdb9", roof: "#8b6251", hexRoof: "#8b6251", sign: { lines: ["FACULTY OF SOCIAL", "SCIENCES AND HUMANITIES"], board: "#f4f3f0", ink: "#27346b" } },
  },
  {
    placeId: "law", file: FACULTY, at: [7.536343, 6.307033], turn: 181.6,
    coat: { wall: "#d99a78", entrance: "#e7c25e", band: "#80606a", roof: "#9e624c", hexRoof: "#c4855a", sign: { lines: ["FACULTY OF LAW"], board: "#e7c25e", ink: "#1d1a18" } },
  },
  {
    placeId: "environmental-sciences", file: FACULTY, at: [7.539761, 6.306174], turn: 274.1,
    coat: { wall: "#cb7c60", entrance: "#cb7c60", band: "#d3dfcd", roof: "#8f6552", hexRoof: "#8f6552", sign: { lines: ["FACULTY OF", "ENVIRONMENTAL SCIENCES"], board: "#10241a", ink: "#f2f2ea" } },
  },
  {
    placeId: "education", file: FACULTY, at: [7.540155, 6.306948], turn: 0.9,
    coat: { wall: "#dd9a6c", entrance: "#dd9a6c", band: "#c9c2ae", roof: "#83786a", hexRoof: "#b8634d", sign: { lines: ["FACULTY OF EDUCATION"], board: "#dd9a6c", ink: "#1f2f55" } },
  },
  {
    placeId: "fans", file: FACULTY, at: [7.539091, 6.30826], turn: 1.2,
    coat: { wall: "#da9880", entrance: "#da9880", band: "#ddd0a4", roof: "#8a5c4e", hexRoof: "#8a5c4e", sign: { lines: ["FACULTY OF APPLIED", "NATURAL SCIENCES"], board: "#2a2f33", ink: "#f4f3ee" } },
  },
];

// Parts of the area the founder described as mostly student lodges (21 Dec 2026). They are
// soft labels over the whole area on purpose: nobody has checked single buildings yet.
export const areas: { name: string; at: LngLat }[] = [
  { name: "Lodges", at: [7.5483, 6.3035] }, // past the Faculty of Engineering
  { name: "Lodges", at: [7.5283, 6.3088] }, // along the road from Middle Gate to Front Gate
];

// Shortcuts the founder has walked and filmed, written along the path on the map.
export const shortcuts: { name: string; line: LngLat[] }[] = [
  {
    name: "Shortcut to Hall B",
    line: [
      [7.539394, 6.305915], [7.539437, 6.305849], [7.539355, 6.305691], [7.539218, 6.305601], [7.539132, 6.305493],
      [7.539132, 6.305288], [7.53915, 6.305252], [7.539244, 6.305069], [7.539294, 6.304951],
    ],
  },
];
