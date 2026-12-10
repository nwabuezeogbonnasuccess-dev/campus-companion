import type { Metadata } from "next";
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
    <PageShell title={`About ${brand.name}`} intro={brand.tagline}>
      <h2 className="font-display text-xl font-bold">What we&apos;re building</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {features.map((f) => (
          <li key={f.name} className="py-4">
            <p className="font-display text-lg font-semibold">{f.name}</p>
            <p className="mt-1 max-w-[52ch] text-muted">{f.detail}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-muted">
        An independent student project, not affiliated with ESUT. Launching before the 2027 freshers&apos; intake.
      </p>
    </PageShell>
  );
}
