import type { ReactNode } from "react";

// The standard layout for a page: a big title, a short intro, then the content.
// The title rises in as the page opens and the rest follows a moment later.
// Extra space at the bottom keeps content clear of the phone's bottom menu.
// `above` sits over the title, for a "back" link.
export function PageShell({
  title,
  intro,
  above,
  children,
}: {
  title: string;
  intro?: ReactNode;
  above?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-[max(1.75rem,env(safe-area-inset-top))] pb-32 sm:px-8 lg:pt-12 lg:pb-16">
      {above}
      <h1 className="page-title font-display text-[clamp(2.6rem,11vw,4rem)] leading-[0.92] font-extrabold tracking-[-0.03em]">
        {title}
      </h1>
      {intro ? <p className="page-body mt-4 max-w-[46ch] text-lg text-muted">{intro}</p> : null}
      {children ? <div className="page-body mt-8">{children}</div> : null}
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
