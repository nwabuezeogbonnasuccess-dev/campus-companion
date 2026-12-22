// Campus updates. Every notice needs a source. Newest first.
export type Notice = { date: string; title: string; text: string; source: string; sourceUrl?: string };

// Example:
// { date: "2027-01-20", title: "...", text: "...", source: "Notice board, Admin block" },
export const notices: Notice[] = [];

// What changed in the app itself. Newest first.
export const appChanges: { date: string; changes: string[] }[] = [
  {
    date: "2026-12-22",
    changes: [
      "A home screen, with Got a class? to get directions to your hall",
      "Walk around campus at eye level, with grass and trees from our own videos",
      "Choose a faster pace in the walking view",
      "Voice directions no longer cut themselves off",
      "A fresh look for every page",
    ],
  },
  { date: "2026-12-21", changes: ["Real 3D buildings made from our campus videos, starting with Hall B and Management Sciences"] },
  {
    date: "2026-12-19",
    changes: [
      "Search the map, and tap any building to open it",
      "Walking directions with voice, and a preview you can watch from home",
      "Name buildings and keep your own places",
      "GPA calculator, class timetable and first-weeks checklist",
      "The campus map works with no internet",
      "A light map, bigger text and more choices in Settings",
    ],
  },
  { date: "2026-12-15", changes: ["Campus buildings stand up in 3D"] },
  { date: "2026-12-11", changes: ["The real campus map arrives", "The app opens with no internet"] },
];
