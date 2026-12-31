// A senior student's notebook: the marks someone leaves on the pages they hand down to a fresher
// (founder, 31 Dec 2026: the handbook should feel written by a friendly senior, not a generic app).
// All three are decoration only: hidden from screen readers, and still in reduced motion.
import type { CSSProperties, ReactNode } from "react";

// A highlighter stroke behind the words that matter, swept on once.
export function Marker({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <span className="marker" style={{ "--marker-delay": `${delay}ms` } as CSSProperties}>
      {children}
    </span>
  );
}

// A number circled in pen, a little rough, as if drawn by hand. Each one leans differently.
export function PenCircle({ n, done, lean = 0, size = 44 }: { n: number | string; done: boolean; lean?: number; size?: number }) {
  return (
    <span aria-hidden className="relative grid shrink-0 place-items-center font-display text-lg font-bold" style={{ width: size, height: size }}>
      <svg viewBox="0 0 44 44" className="pen-circle absolute inset-0" style={{ transform: `rotate(${lean}deg)` }}>
        <path
          d="M22 4.5c9.6-.4 17.6 7.2 17.4 17.4-.2 9.9-8.4 17.8-18.1 17.6C11.6 39.3 4.3 31.2 4.6 21.6 4.9 12.9 11.4 6.1 19.8 4.8c3-.5 6.8-.2 9.4 1"
          fill={done ? "var(--sunrise)" : "none"}
          fillOpacity={done ? 0.22 : 0}
          stroke={done ? "var(--sunrise)" : "var(--muted)"}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span className={`relative ${done ? "text-sunrise-ink" : "text-ink"}`}>{n}</span>
    </span>
  );
}

// The small strip of ESUT's red earth that opens a section: our one repeated mark.
export function EarthMark({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block h-1.5 w-10 rounded-full bg-laterite ${className}`} />;
}
