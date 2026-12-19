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
    <PageShell title="Academic starter pack" intro="Tools and guides for how academics work."
      above={<BackLink href="/more" label="More" />}
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {tools.map(({ href, label, detail, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-4 rounded-2xl bg-surface px-5 py-4 ring-1 ring-line">
              <Icon aria-hidden size={26} className="shrink-0 text-sunrise-ink" />
              <span>
                <span className="block font-display text-lg font-bold">{label}</span>
                <span className="block text-muted">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-3 font-display text-xl font-bold">Guides</h2>
      <GuideList guides={starterGuides} base="/starter-pack" />
    </PageShell>
  );
}
