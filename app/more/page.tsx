import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, GraduationCap, Info, LifeBuoy, MapPin, Megaphone, Settings, type LucideIcon } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "More" };

type Item = { href: string; label: string; detail: string; icon: LucideIcon };

// The four places students go to, as big tiles; then the app's own pages as a plain list.
const tiles: Item[] = [
  { href: "/help", label: "Help desk", detail: "Answers to what freshers ask", icon: LifeBuoy },
  { href: "/starter-pack", label: "Academics", detail: "GPA, timetable and how grading works", icon: GraduationCap },
  { href: "/updates", label: "Campus updates", detail: "Notices, with sources", icon: Megaphone },
  { href: "/my-places", label: "My places", detail: "Spots you've added", icon: MapPin },
];
const rows: Item[] = [
  { href: "/settings", label: "Settings", detail: "Theme, text size, voice and offline map", icon: Settings },
  { href: "/about", label: "About this project", detail: "Who we are and what we're building", icon: Info },
];

export default function More() {
  return (
    <PageShell title="More">
      <ul className="stagger grid grid-cols-2 gap-3">
        {tiles.map(({ href, label, detail, icon: Icon }, i) => (
          <li key={href} style={{ "--i": i } as CSSProperties}>
            <Link
              href={href}
              className="press flex h-full min-h-40 flex-col justify-between rounded-3xl bg-surface p-4 ring-1 ring-line sm:p-5"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-sunrise/15 text-sunrise-ink">
                <Icon aria-hidden size={24} strokeWidth={2.25} />
              </span>
              <span>
                <span className="block font-display text-xl leading-tight font-bold">{label}</span>
                <span className="mt-1 block text-sm leading-snug text-muted">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <ul className="mt-8 divide-y divide-line border-y border-line">
        {rows.map(({ href, label, detail, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="press flex items-center gap-4 py-4">
              <Icon aria-hidden size={22} className="shrink-0 text-muted" />
              <span className="flex-1">
                <span className="block text-lg font-semibold">{label}</span>
                <span className="block text-muted">{detail}</span>
              </span>
              <ChevronRight aria-hidden size={20} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-12 text-sm text-muted">
        {brand.name}: {brand.tagline} An independent student project, not an official ESUT app.
      </p>
    </PageShell>
  );
}
