import type { ReactNode } from "react";

// The standard layout for a page: a big title, a short intro, then the content.
// Extra space at the bottom keeps content clear of the phone's bottom menu.
// `above` sits over the title, for a "back" link.
export function PageShell({
  title,
  intro,
  above,
  children,
}: {
  title: string;
  intro?: string;
  above?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-[max(1.75rem,env(safe-area-inset-top))] pb-32 sm:px-8 lg:pt-12 lg:pb-16">
      {above}
      <h1 className="font-display text-4xl leading-none font-extrabold tracking-[-0.02em] sm:text-5xl">{title}</h1>
      {intro ? <p className="mt-4 max-w-[52ch] text-lg text-muted">{intro}</p> : null}
      {children ? <div className="mt-8">{children}</div> : null}
    </div>
  );
}

// A plain note saying what is coming and when, so placeholder pages stay honest.
export function BuildNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-8 flex gap-3 rounded-2xl bg-surface px-5 py-4 text-muted">
      <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-sunrise" />
      <span>{children}</span>
    </p>
  );
}
