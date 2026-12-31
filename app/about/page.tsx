import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "About" };

const features = [
  {
    name: "Campus map",
    detail: "Every building, entrance and walkway on Agbani, in 3D, with walking directions that talk you there.",
  },
  {
    name: "Freshers' Centre",
    detail: "The handbook seniors wish they'd had: clearance, registration, hostels, food and more.",
  },
  { name: "Help desk", detail: "Quick answers to the questions every fresher asks." },
  { name: "Services", detail: "Where to eat, buy textbooks, print, wash clothes, get cash and get around." },
  { name: "Academics", detail: "Grading, CGPA, carry-overs and course registration, explained." },
  { name: "Campus updates", detail: "Deadlines and notices, with the source shown on every one." },
];

export default function About() {
  return (
    <PageShell title={brand.name} intro={brand.tagline} above={<BackLink href="/more" label="More" />}>
      <div className="relative -mx-5 aspect-[16/10] overflow-hidden sm:mx-0 sm:rounded-3xl">
        {/* unoptimized: the image resizer can't pass the private-preview lock (see components/Home.tsx) */}
        <Image src="/images/campus-home.webp" alt="ESUT Agbani in our 3D campus map" fill unoptimized sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
      </div>

      <p className="mt-8 max-w-[52ch] text-xl leading-relaxed">
        An older brother for every ESUT student: it knows the way to every hall, what to do in your first weeks, and
        where to find what you need. Made at ESUT, from walking and filming the campus ourselves.
      </p>

      <h2 className="mt-12 font-display text-2xl font-bold">What&apos;s inside</h2>
      <ul className="stagger mt-4 grid gap-3 sm:grid-cols-2">
        {features.map((f, i) => (
          <li key={f.name} style={{ "--i": i } as CSSProperties} className="rounded-2xl bg-surface p-4">
            <p className="font-display text-lg font-bold">{f.name}</p>
            <p className="mt-1 text-muted">{f.detail}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 font-display text-2xl font-bold">Where the map comes from</h2>
      <p className="mt-3 max-w-[60ch] text-muted">
        Roads, paths and places are from <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a>{" "}
        contributors, in a base map from <a href="https://openfreemap.org" className="underline">OpenFreeMap</a> that we keep on our own server. Many building
        outlines were found in satellite photos by{" "}
        <a href="https://github.com/microsoft/GlobalMLBuildingFootprints" className="underline">Microsoft</a>. Both are
        shared under the Open Database Licence. The 3D buildings, trees and grass come from our own videos of the
        campus, and our team is checking everything on foot.
      </p>
      <p className="mt-10 border-l-4 border-laterite pl-4 text-muted">
        An independent student project, not affiliated with ESUT. Launching before the 2027 freshers&apos; intake.
      </p>
    </PageShell>
  );
}
