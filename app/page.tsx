import { CampusSketch } from "@/components/CampusSketch";
import { brand } from "@/lib/brand";

// The six MVP 1 features, in the order of the plan.
const features = [
  {
    name: "Campus map",
    detail: "Every building, entrance and walkway on Agbani, with walking directions that talk you there.",
  },
  {
    name: "Freshers' Centre",
    detail: "The handbook seniors wish they'd had: clearance, registration, hostels, food and more.",
  },
  {
    name: "Help desk",
    detail: "Quick answers to the questions every fresher asks.",
  },
  {
    name: "Services directory",
    detail: "Where to print, eat, wash clothes, withdraw cash and get around.",
  },
  {
    name: "Academic starter pack",
    detail: "Grading, CGPA, carry-overs and course registration, explained.",
  },
  {
    name: "Campus updates",
    detail: "Deadlines and notices, with the source shown on every one.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-8 sm:px-8">
      <header className="py-2">
        <p className="font-display text-lg font-semibold tracking-tight">{brand.name}</p>
      </header>

      {/* Phones: headline, sketch, list. Wide screens: text on the left, sketch on the right. */}
      <main className="mt-8 grid flex-1 gap-10 lg:mt-14 lg:grid-cols-[1.05fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-12">
        <div className="lg:col-start-1">
          <h1
            className="font-display text-[clamp(2.75rem,10vw,5rem)] leading-[0.95] font-extrabold tracking-[-0.03em]"
            style={{ fontStretch: "82%" }}
          >
            Find your way around Agbani.
          </h1>
          <p className="mt-5 max-w-[34ch] text-lg text-muted">{brand.tagline}</p>
        </div>

        <section aria-labelledby="building-heading" className="lg:col-start-1 lg:row-start-2">
          <h2 id="building-heading" className="font-display text-xl font-bold">
            What we&apos;re building
          </h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {features.map((feature) => (
              <li key={feature.name} className="py-4">
                <p className="font-display text-lg font-semibold">{feature.name}</p>
                <p className="mt-1 max-w-[52ch] text-muted">{feature.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <figure className="row-start-2 lg:sticky lg:top-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="mx-auto max-w-md lg:max-w-none">
            <CampusSketch />
          </div>
          <figcaption className="mx-auto mt-3 max-w-md text-sm text-muted lg:max-w-none">
            A sketch of the map style. The real map is drawn from campus data checked on foot.
          </figcaption>
        </figure>
      </main>

      <footer className="mt-14 text-sm text-muted">
        <p>An independent student project, not affiliated with ESUT.</p>
        <p className="mt-1">Launching before the 2027 freshers&apos; intake.</p>
      </footer>
    </div>
  );
}
