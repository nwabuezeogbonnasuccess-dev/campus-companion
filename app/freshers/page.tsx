import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ListChecks } from "lucide-react";
import { GuideList } from "@/components/GuideList";
import { EarthMark, Marker } from "@/components/Notebook";
import { PageShell } from "@/components/PageShell";
import { fresherGuides } from "@/content/guides";

export const metadata: Metadata = { title: "Freshers' Centre" };

export default function Freshers() {
  const ready = fresherGuides.filter((g) => g.sections.length).length;
  return (
    <PageShell
      title="Freshers' Centre"
      intro={
        <>
          Everything about your first year at ESUT, in the order you&apos;ll meet it. <Marker delay={500}>Written from real student experience.</Marker>
        </>
      }
    >
      <EarthMark className="mb-3" />
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-bold">Your first year, step by step</h2>
        {ready ? (
          <p className="shrink-0 text-muted">
            {ready} of {fresherGuides.length} ready
          </p>
        ) : null}
      </div>
      <div className="mt-5">
        <GuideList guides={fresherGuides} base="/freshers" />
      </div>

      <Link
        href="/freshers/checklist"
        className="press taped mt-12 flex -rotate-1 items-center gap-4 rounded-sm bg-surface-raised px-5 py-5 shadow-lg"
      >
        <ListChecks aria-hidden size={22} className="shrink-0 text-sunrise-ink" />
        <span className="flex-1">
          <span className="block font-semibold">First-weeks checklist</span>
          <span className="block text-sm text-muted">Things to sort out, if you like ticking them off</span>
        </span>
        <ChevronRight aria-hidden size={20} className="text-muted" />
      </Link>
    </PageShell>
  );
}
