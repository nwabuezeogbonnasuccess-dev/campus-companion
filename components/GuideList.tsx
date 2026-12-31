import type { CSSProperties } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Guide } from "@/content/guides";
import { PenCircle } from "@/components/Notebook";

// Each circle leans its own way, like circles drawn by hand down a page.
const LEANS = [-8, 5, -3, 9, -6, 2, -10, 7, -2, 4];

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
            {/* The path between stops: a dashed pencil line down the page. */}
            {last ? null : <span aria-hidden className="absolute top-13 bottom-1 left-[1.3125rem] border-l-2 border-dashed border-line" />}
            <Link href={`${base}/${g.slug}`} className="press group flex min-h-18 items-start gap-4 py-2.5">
              {numbered ? (
                <PenCircle n={i + 1} done={written} lean={LEANS[i % LEANS.length]} />
              ) : (
                <span aria-hidden className="grid size-11 shrink-0 place-items-center">
                  <span className={`size-3 rounded-full ${written ? "bg-sunrise" : "border-2 border-muted"}`} />
                </span>
              )}
              <span className="min-w-0 flex-1 pt-1.5">
                <span className="block font-display text-xl leading-tight font-semibold">{g.title}</span>
                <span className="mt-0.5 block text-muted">
                  {written ? "Ready to read" : `Being written · will answer ${g.questions.length} questions`}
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
