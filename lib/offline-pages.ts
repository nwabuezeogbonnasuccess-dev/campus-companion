// Pages saved on the phone as soon as the app is installed, so they open with no internet.
// When you add a new page to the app, add its address here too.
import { fresherGuides, starterGuides } from "@/content/guides";

export const offlinePages = [
  "/",
  "/map",
  "/freshers",
  "/services",
  "/help",
  "/more",
  "/starter-pack",
  "/updates",
  "/settings",
  "/about",
  "/my-places",
  "/freshers/checklist",
  "/starter-pack/gpa",
  "/starter-pack/timetable",
  ...fresherGuides.map((g) => `/freshers/${g.slug}`),
  ...starterGuides.map((g) => `/starter-pack/${g.slug}`),
  "/~offline",
];
