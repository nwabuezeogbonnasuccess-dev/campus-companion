// The app's main menu. Each tab lists the addresses that count as "inside" it,
// so the right tab stays highlighted on its sub-pages.

export type Tab = {
  href: string;
  label: string;
  icon: "map" | "freshers" | "services" | "help" | "more";
  match: string[];
};

export const tabs: Tab[] = [
  { href: "/", label: "Map", icon: "map", match: ["/"] },
  { href: "/freshers", label: "Freshers", icon: "freshers", match: ["/freshers"] },
  { href: "/services", label: "Services", icon: "services", match: ["/services"] },
  { href: "/help", label: "Help", icon: "help", match: ["/help"] },
  {
    href: "/more",
    label: "More",
    icon: "more",
    match: ["/more", "/my-places", "/starter-pack", "/updates", "/settings", "/about"],
  },
];

export function isActive(tab: Tab, pathname: string): boolean {
  return tab.match.some((m) => (m === "/" ? pathname === "/" : pathname === m || pathname.startsWith(`${m}/`)));
}
