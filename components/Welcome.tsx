"use client";

// The welcome tour: five short screens with Enyioma, shown once, the first time someone opens Home.
// It never shows when they arrive from a link (a shared place or route), so it never stands
// between a student and their directions. Settings has "Show the welcome tour again".
//
// Every screen only describes what the app really does today. Enyioma's lines follow the
// character guide: short, plain English, at most one Pidgin phrase and one emoji, no pronouns.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Enyioma, type Pose } from "@/components/Enyioma";
import { brand } from "@/lib/brand";
import { createStore } from "@/lib/store";

export const welcomeSeen = createStore<boolean>("welcome-seen", false);

const STEPS: { pose: Pose; title: string; text: string; small?: string }[] = [
  {
    pose: "hello",
    title: "Welcome to ESUT",
    text: "I'm Enyioma. I got lost here on my first day, so let's make sure you don't.",
    small: `${brand.name} is an independent student project, not an official ESUT app.`,
  },
  {
    pose: "pointing",
    title: "Find any place",
    text: "Type a building, office or service, then tap Directions and follow the orange line.",
    small: "For now every route says \u201cDraft route\u201d: our team hasn't walked them all on foot yet.",
  },
  {
    pose: "lost",
    title: "Lost? No wahala",
    text: "Everybody gets lost here at least once. Tap \u201cI'm lost\u201d on the map and I'll tell you what's around you.",
  },
  {
    pose: "thinking",
    title: "Spot something wrong?",
    text: "This map is new. Tap \u201cReport a mistake\u201d on any place and our team will check it.",
  },
  {
    pose: "celebrating",
    title: "You're ready",
    text: "Go and find your first building. \u{1F389}",
  },
];

export function Welcome() {
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  // The tour sits closed in the page. Once the page is ready in the browser, it opens if this
  // phone hasn't seen it and the student didn't come from a link. A real <dialog> keeps the
  // keyboard inside it, and Escape closes it.
  useEffect(() => {
    if (!welcomeSeen.get() && window.location.hash === "") dialog.current?.showModal();
  }, []);
  useEffect(() => {
    if (dialog.current?.open) next.current?.focus();
  }, [step]);

  const finish = () => {
    welcomeSeen.set(true);
    dialog.current?.close();
  };
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="welcome-title"
      aria-describedby="welcome-text"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
      className="m-auto w-[min(100%-2rem,26rem)] rounded-3xl bg-page p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-page/80"
    >
      <div className="flex justify-end px-4 pt-4">
        <button
          type="button"
          onClick={finish}
          className="min-h-11 rounded-full px-4 font-semibold text-muted underline-offset-4 hover:underline"
        >
          Skip
        </button>
      </div>

      <div key={step} className="sheet-up px-6 pb-2 text-center">
        <Enyioma pose={s.pose} size={168} />
        <h2 id="welcome-title" className="mt-6 font-display text-3xl leading-tight font-bold">
          {s.title}
        </h2>
        <p id="welcome-text" className="mt-3 text-lg">
          {s.text}
        </p>
        {s.small ? <p className="mt-3 text-sm text-muted">{s.small}</p> : null}
      </div>

      <p className="sr-only" aria-live="polite">
        Step {step + 1} of {STEPS.length}
      </p>
      <div aria-hidden className="mt-5 flex justify-center gap-2">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-2 rounded-full transition-all motion-reduce:transition-none ${i === step ? "w-6 bg-sunrise" : "w-2 bg-line"}`} />
        ))}
      </div>

      <div className="flex gap-3 p-5">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            aria-label="Back"
            className="press grid size-14 shrink-0 place-items-center rounded-full bg-surface ring-1 ring-line"
          >
            <ArrowLeft aria-hidden size={22} />
          </button>
        ) : null}
        <button
          ref={next}
          type="button"
          onClick={() => (last ? finish() : setStep(step + 1))}
          className="press flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-sunrise px-6 text-lg font-semibold text-on-sunrise"
        >
          {last ? "Let's go" : step === 0 ? "Show me around" : "Next"}
          {last ? null : <ArrowRight aria-hidden size={20} />}
        </button>
      </div>
    </dialog>
  );
}
