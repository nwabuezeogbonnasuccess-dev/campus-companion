import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, GraduationCap, Info, LifeBuoy, MapPin, Megaphone, Settings, type LucideIcon } from "lucide-react";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "More" };

const links: { href: string; label: string; detail: string; icon: LucideIcon }[] = [
  { href: "/help", label: "Help desk", detail: "Quick answers to the questions every fresher asks", icon: LifeBuoy },
  { href: "/my-places", label: "My places", detail: "Buildings you've named and spots you've added", icon: MapPin },
  { href: "/starter-pack", label: "Academic starter pack", detail: "GPA calculator, timetable and guides", icon: GraduationCap },
  { href: "/updates", label: "Campus updates", detail: "Notices and deadlines, with sources", icon: Megaphone },
  { href: "/settings", label: "Settings", detail: "Theme, text size, voice and offline map", icon: Settings },
  { href: "/about", label: "About this project", detail: "Who we are and what we're building", icon: Info },
];

export default function More() {
  return (
    <PageShell title="More">
      <ul className="divide-y divide-line border-y border-line">
        {links.map(({ href, label, detail, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-4 py-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-sunrise-ink">
                <Icon aria-hidden size={20} strokeWidth={2.25} />
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg font-semibold">{label}</span>
                <span className="block text-muted">{detail}</span>
              </span>
              <ChevronRight aria-hidden size={20} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
