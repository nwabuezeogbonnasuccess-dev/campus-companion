import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, CalendarDays } from "lucide-react";
import { GuideList } from "@/components/GuideList";
import { BackLink } from "@/components/GuidePage";
import { PageShell } from "@/components/PageShell";
import { starterGuides } from "@/content/guides";

export const metadata: Metadata = { title: "Academic starter pack" };

const tools = [
  { href: "/starter-pack/gpa", label: "GPA calculator", detail: "This semester and overall", icon: Calculator },
  { href: "/starter-pack/timetable", label: "My timetable", detail: "Your classes, day by day", icon: CalendarDays },
];

export default function StarterPack() {
  return (
    <PageShell
      title="Academics"
      intro="How grading, registration and exams work here, with tools for your GPA and classes."
      above={<BackLink href="/more" label="More" />}
    >
      <ul className="stagger grid grid-cols-2 gap-3">
        {tools.map(({ href, label, detail, icon: Icon }, i) => (
          <li key={href} style={{ "--i": i } as CSSProperties}>
            <Link
              href={href}
              className="press flex h-full min-h-36 flex-col justify-between rounded-3xl bg-sunrise p-4 text-on-sunrise sm:p-5"
            >
              <Icon aria-hidden size={28} strokeWidth={2.25} />
              <span>
                <span className="block font-display text-xl leading-tight font-bold">{label}</span>
                <span className="mt-1 block text-sm leading-snug">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-12 mb-5 font-display text-2xl font-bold">Guides</h2>
      <GuideList guides={starterGuides} base="/starter-pack" numbered={false} />
    </PageShell>
  );
}
