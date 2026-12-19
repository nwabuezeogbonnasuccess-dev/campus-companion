import type { Metadata } from "next";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "About" };

const features = [
  {
    name: "Campus map",
    detail: "Every building, entrance and walkway on Agbani, with walking directions that talk you there.",
  },
  {
    name: "Freshers' Centre",
    detail: "The handbook seniors wish they'd had: clearance, registration, hostels, food and more.",
  },
  { name: "Help desk", detail: "Quick answers to the questions every fresher asks." },
  { name: "Services directory", detail: "Where to print, eat, wash clothes, withdraw cash and get around." },
  { name: "Academic starter pack", detail: "Grading, CGPA, carry-overs and course registration, explained." },
  { name: "Campus updates", detail: "Deadlines and notices, with the source shown on every one." },
];

export default function About() {
  return (
    <PageShell title={`About ${brand.name}`} intro={brand.tagline}
      above={<BackLink href="/more" label="More" />}
    >
      <h2 className="font-display text-xl font-bold">What we&apos;re building</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {features.map((f) => (
          <li key={f.name} className="py-4">
            <p className="font-display text-lg font-semibold">{f.name}</p>
            <p className="mt-1 max-w-[52ch] text-muted">{f.detail}</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-xl font-bold">Where the map comes from</h2>
      <p className="mt-2 max-w-[60ch] text-muted">
        Roads, paths and places are from <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a>{" "}
        contributors, served by <a href="https://openfreemap.org" className="underline">OpenFreeMap</a>. Many building
        outlines were found in satellite photos by{" "}
        <a href="https://github.com/microsoft/GlobalMLBuildingFootprints" className="underline">Microsoft</a>. Both are
        shared under the Open Database Licence. Our team is checking them on foot.
      </p>
      <p className="mt-8 text-muted">
        An independent student project, not affiliated with ESUT. Launching before the 2027 freshers&apos; intake.
      </p>
    </PageShell>
  );
}
