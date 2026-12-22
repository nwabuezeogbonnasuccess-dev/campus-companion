// The app's main menu. Each tab lists the addresses that count as "inside" it,
// so the right tab stays highlighted on its sub-pages.

export type Tab = {
  href: string;
  label: string;
  icon: "home" | "map" | "freshers" | "services" | "more";
  match: string[];
};

export const tabs: Tab[] = [
  { href: "/", label: "Home", icon: "home", match: ["/"] },
  { href: "/map", label: "Map", icon: "map", match: ["/map"] },
  { href: "/freshers", label: "Freshers", icon: "freshers", match: ["/freshers"] },
  { href: "/services", label: "Services", icon: "services", match: ["/services"] },
  {
    href: "/more",
    label: "More",
    icon: "more",
    match: ["/more", "/help", "/my-places", "/starter-pack", "/updates", "/settings", "/about"],
  },
];

export function isActive(tab: Tab, pathname: string): boolean {
  return tab.match.some((m) => (m === "/" ? pathname === "/" : pathname === m || pathname.startsWith(`${m}/`)));
}
