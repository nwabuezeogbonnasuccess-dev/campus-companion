import Link from "next/link";
import { CampusSketch } from "@/components/CampusSketch";
import { BuildNote } from "@/components/PageShell";
import { brand } from "@/lib/brand";

// The Map tab. The app opens here. The interactive 3D map replaces the sketch
// during the map-viewer build (February to April 2027).
export default function MapTab() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 pt-[max(1.75rem,env(safe-area-inset-top))] pb-32 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16 lg:pt-14 lg:pb-16">
      <div>
        <p className="font-display text-lg font-semibold tracking-tight lg:hidden">{brand.name}</p>
        <h1
          className="mt-6 font-display text-[clamp(2.75rem,10vw,5rem)] leading-[0.95] font-extrabold tracking-[-0.03em] lg:mt-0"
          style={{ fontStretch: "82%" }}
        >
          Find your way around Agbani.
        </h1>
        <p className="mt-5 max-w-[34ch] text-lg text-muted">{brand.tagline}</p>
        <BuildNote>
          The interactive 3D campus map arrives here, with search, building details and walking directions.{" "}
          <Link href="/about" className="font-semibold text-ink underline decoration-sunrise underline-offset-4">
            See what we&apos;re building
          </Link>
        </BuildNote>
      </div>

      <figure className="mx-auto w-full max-w-md lg:max-w-none">
        <CampusSketch />
        <figcaption className="mt-3 text-sm text-muted">
          A sketch of the map style. The real map is drawn from campus data checked on foot.
        </figcaption>
      </figure>
    </div>
  );
}
