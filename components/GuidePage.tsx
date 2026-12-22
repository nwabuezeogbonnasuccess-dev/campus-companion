import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { AskForm } from "@/components/AskForm";
import { PageShell } from "@/components/PageShell";
import type { Guide } from "@/content/guides";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="-ml-1 mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-muted">
      <ArrowLeft aria-hidden size={18} /> {label}
    </Link>
  );
}

// One guide. With no sections yet, it says so and lists what it will answer.
export function GuidePage({ guide, back }: { guide: Guide; back: { href: string; label: string } }) {
  const written = guide.sections.length > 0;
  return (
    <PageShell title={guide.title} above={<BackLink {...back} />}>
      {guide.sections.map((s) => (
        <section key={s.heading} className="mb-8 max-w-[60ch]">
          <h2 className="font-display text-xl font-bold">{s.heading}</h2>
          <p className="mt-2 text-lg leading-relaxed">{s.text}</p>
          {s.steps ? (
            <ol className="mt-3 list-decimal space-y-2 pl-6 text-lg leading-relaxed marker:text-muted">
              {s.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : null}
        </section>
      ))}

      {written && guide.checked ? <p className="mb-8 text-muted">Last checked {guide.checked}.</p> : null}

      {guide.questions.length ? (
        <section className="max-w-[60ch]">
          <h2 className="font-display text-xl font-bold">
            {written ? "Still to confirm" : "This guide is being written"}
          </h2>
          <p className="mt-2 text-muted">
            {written
              ? "We're asking students and offices about these:"
              : "We'd rather wait than guess. These are the questions it will answer:"}
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-lg marker:text-sunrise">
            {guide.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {guide.mapSearch ? (
        <Link
          href={`/map#find=${encodeURIComponent(guide.mapSearch)}`}
          className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-surface px-5 font-semibold ring-1 ring-line"
        >
          <MapPin aria-hidden size={18} /> Search the map
        </Link>
      ) : null}

      <div className="mt-10">
        <AskForm
          title="Know the answer, or have a question?"
          subject={guide.title}
          hint="Tell us what you know, or what you need to find out."
        />
      </div>
    </PageShell>
  );
}
