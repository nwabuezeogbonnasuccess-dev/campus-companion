import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Guide } from "@/content/guides";

export function GuideList({ guides, base }: { guides: Guide[]; base: string }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {guides.map((g) => (
        <li key={g.slug}>
          <Link href={`${base}/${g.slug}`} className="flex min-h-16 items-center gap-4 py-3">
            <span className="flex-1">
              <span className="block font-display text-lg font-semibold">{g.title}</span>
              {g.sections.length ? null : <span className="block text-sm text-muted">Being written</span>}
            </span>
            <ChevronRight aria-hidden size={20} className="text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
