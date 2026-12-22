import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, PenLine } from "lucide-react";
import { AskForm } from "@/components/AskForm";
import { PageShell } from "@/components/PageShell";
import type { Guide } from "@/content/guides";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="press -ml-1 mb-5 inline-flex min-h-11 items-center gap-2 font-semibold text-muted">
      <ArrowLeft aria-hidden size={18} /> {label}
    </Link>
  );
}

// One guide. With no sections yet, it says so and lists what it will answer.
export function GuidePage({ guide, back }: { guide: Guide; back: { href: string; label: string } }) {
  const written = guide.sections.length > 0;
  return (
    <PageShell
      title={guide.title}
      above={<BackLink {...back} />}
      intro={written && guide.checked ? `Last checked ${guide.checked}.` : undefined}
    >
      {guide.sections.map((s) => (
        <section key={s.heading} className="mb-10 max-w-[60ch]">
          <h2 className="font-display text-2xl font-bold">{s.heading}</h2>
          <p className="mt-3 text-lg leading-relaxed">{s.text}</p>
          {s.steps ? (
            <ol className="mt-4 space-y-3">
              {s.steps.map((step, i) => (
                <li key={step} className="flex gap-4 text-lg leading-relaxed">
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-surface font-display font-bold text-sunrise-ink"
                  >
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ))}

      {guide.questions.length ? (
        <section className="max-w-[60ch] rounded-3xl bg-surface p-5 sm:p-6">
          <h2 className="flex items-center gap-3 font-display text-2xl font-bold">
            <PenLine aria-hidden size={22} className="text-sunrise-ink" />
            {written ? "Still to confirm" : "Being written"}
          </h2>
          <p className="mt-2 text-muted">
            {written
              ? "We're asking students and offices about these:"
              : "We'd rather wait than guess. When it's ready, this guide will answer:"}
          </p>
          <ul className="stagger mt-4 space-y-3">
            {guide.questions.map((q, i) => (
              <li
                key={q}
                style={{ "--i": i } as CSSProperties}
                className="border-l-4 border-laterite pl-4 text-lg leading-snug font-semibold"
              >
                {q}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {guide.mapSearch ? (
        <Link
          href={`/map#find=${encodeURIComponent(guide.mapSearch)}`}
          className="press mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-sunrise px-5 font-semibold text-on-sunrise"
        >
          <MapPin aria-hidden size={18} /> See them on the map
        </Link>
      ) : null}

      <div className="mt-12">
        <AskForm
          title="Know the answer, or have a question?"
          subject={guide.title}
          hint="Tell us what you know, or what you need to find out."
        />
      </div>
    </PageShell>
  );
}
