import { CampusMap } from "@/components/CampusMap";

// The Map tab. The app opens here, straight onto the campus map.
// Height = screen minus the menu (bottom on phones, top on computers).
export default function MapTab() {
  return (
    <div className="h-[calc(100dvh-4rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">Campus map of ESUT Agbani</h1>
      <CampusMap />
    </div>
  );
}
