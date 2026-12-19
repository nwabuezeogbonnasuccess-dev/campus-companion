import type { Metadata } from "next";
import Link from "next/link";
import { ListChecks } from "lucide-react";
import { GuideList } from "@/components/GuideList";
import { PageShell } from "@/components/PageShell";
import { fresherGuides } from "@/content/guides";

export const metadata: Metadata = { title: "Freshers' Centre" };

export default function Freshers() {
  return (
    <PageShell title="Freshers' Centre" intro="The handbook seniors wish they'd had, written from real student experience.">
      <Link href="/freshers/checklist" className="flex items-center gap-4 rounded-2xl bg-sunrise px-5 py-4 text-on-sunrise">
        <ListChecks aria-hidden size={28} className="shrink-0" />
        <span>
          <span className="block font-display text-xl font-bold">First-weeks checklist</span>
          <span className="block">Tick things off, and add your own</span>
        </span>
      </Link>
      <h2 className="mt-10 mb-3 font-display text-xl font-bold">Guides</h2>
      <GuideList guides={fresherGuides} base="/freshers" />
    </PageShell>
  );
}
