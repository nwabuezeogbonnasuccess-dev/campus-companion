import type { CSSProperties } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Guide } from "@/content/guides";

// The guides as a path, in the order a fresher meets each thing: one numbered stop per
// guide, joined by a line. Finished guides get a filled stop; ones still being written say so.
// `numbered` is for guides that really are a sequence; others get a plain stop.
export function GuideList({ guides, base, numbered = true }: { guides: Guide[]; base: string; numbered?: boolean }) {
  return (
    <ol className="stagger">
      {guides.map((g, i) => {
        const written = g.sections.length > 0;
        const last = i === guides.length - 1;
        return (
          <li key={g.slug} className="relative" style={{ "--i": i } as CSSProperties}>
            {last ? null : <span aria-hidden className="absolute top-12 bottom-0 left-[1.1875rem] w-0.5 bg-line" />}
            <Link href={`${base}/${g.slug}`} className="press group flex min-h-18 items-start gap-4 py-2.5">
              <span
                aria-hidden
                className={`relative grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${
                  written ? "bg-sunrise text-on-sunrise" : "bg-surface text-ink ring-2 ring-line"
                }`}
              >
                {numbered ? i + 1 : <span className={`size-2.5 rounded-full ${written ? "bg-on-sunrise" : "bg-muted"}`} />}
              </span>
              <span className="min-w-0 flex-1 pt-1">
                <span className="block font-display text-xl leading-tight font-semibold">{g.title}</span>
                <span className="mt-0.5 block text-muted">
                  {written ? "Ready to read" : `Being written. Will answer ${g.questions.length} questions`}
                </span>
              </span>
              <ChevronRight aria-hidden size={20} className="mt-2.5 shrink-0 text-muted" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
