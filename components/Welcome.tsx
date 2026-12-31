"use client";

// The welcome: one short screen with Enyioma and five things worth knowing, one line each.
// Shown once, the first time someone opens Home. It never shows when they arrive from a link
// (a shared place, route or meet-up), so it never stands between a student and their directions.
// No account, no email: straight to the app. Settings has "Show the welcome again", and the map's
// side menu shows the same list under "How it works".
//
// Every line only describes what the app really does today.
import { useEffect, useRef } from "react";
import { CircleHelp, Flag, Route, Search, Users, type LucideIcon } from "lucide-react";
import { Enyioma } from "@/components/Enyioma";
import { brand } from "@/lib/brand";
import { createStore } from "@/lib/store";

export const welcomeSeen = createStore<boolean>("welcome-seen", false);

export const HELP_POINTS: { icon: LucideIcon; title: string; line: string }[] = [
  { icon: Search, title: "Find a place", line: "Search, or tap a shape in the map key to see only that kind." },
  { icon: Route, title: "Follow the orange line", line: "Every route says \u201cDraft route\u201d until our team walks it." },
  { icon: CircleHelp, title: "Lost? No wahala", line: "Tap \u201cI'm lost\u201d and Enyioma tells you what's around you." },
  { icon: Users, title: "Meet a friend", line: "Send a meeting spot and watch your friend come to you." },
  { icon: Flag, title: "Spot a mistake", line: "Report it from any place and our team will check it." },
];

export function HelpList() {
  return (
    <ul className="space-y-3 text-left">
      {HELP_POINTS.map(({ icon: Icon, title, line }) => (
        <li key={title} className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-sunrise-ink">
            <Icon aria-hidden size={18} />
          </span>
          <span>
            <span className="block font-semibold">{title}</span>
            <span className="block text-muted">{line}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Welcome() {
  const dialog = useRef<HTMLDialogElement>(null);
  const go = useRef<HTMLButtonElement>(null);

  // A real <dialog> keeps the keyboard inside it, and Escape closes it.
  useEffect(() => {
    if (!welcomeSeen.get() && window.location.hash === "") {
      dialog.current?.showModal();
      go.current?.focus();
    }
  }, []);

  const finish = () => {
    welcomeSeen.set(true);
    dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="welcome-title"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
      className="m-auto max-h-[calc(100%-2rem)] w-[min(100%-2rem,26rem)] overflow-y-auto rounded-3xl bg-page p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-page/80"
    >
      <div className="sheet-up px-6 pt-6 text-center">
        <Enyioma pose="hello" size={104} />
        <h2 id="welcome-title" className="mt-4 font-display text-3xl leading-tight font-bold">
          Welcome to ESUT
        </h2>
        <p className="mt-1 text-muted">Five things worth knowing. No account needed.</p>
      </div>
      <div className="px-6 pt-5">
        <HelpList />
        <p className="mt-4 text-sm text-muted">{brand.name} is an independent student project, not an official ESUT app.</p>
      </div>
      <div className="p-5">
        <button
          ref={go}
          type="button"
          onClick={finish}
          className="press flex min-h-14 w-full items-center justify-center rounded-full bg-sunrise px-6 text-lg font-semibold text-on-sunrise"
        >
          Let&apos;s go
        </button>
      </div>
    </dialog>
  );
}
