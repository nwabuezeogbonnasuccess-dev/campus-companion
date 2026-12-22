"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Plus, X } from "lucide-react";
import { Button, fieldClass } from "@/components/map/bits";
import { useBrowserValue } from "@/lib/store";
import { days, lessons } from "@/lib/student";

export function Timetable() {
  const all = lessons.use();
  const today = useBrowserValue(() => new Date().getDay(), 0); // 1 = Monday, 0 = Sunday
  const [chosen, setChosen] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState("");
  const day = chosen ?? (today || 1);
  const list = all.filter((l) => l.day === day).sort((a, b) => a.start.localeCompare(b.start));

  function add(form: FormData) {
    const text = (key: string) => String(form.get(key) ?? "").trim();
    if (text("end") <= text("start")) return setProblem("The class must end after it starts.");
    setProblem("");
    lessons.set((old) => [
      ...old,
      { id: `l-${Date.now()}`, day, start: text("start"), end: text("end"), course: text("course"), venue: text("venue") },
    ]);
    setAdding(false);
  }

  return (
    <>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {days.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={day === i + 1}
            onClick={() => setChosen(i + 1)}
            className={`press min-h-12 shrink-0 rounded-full px-4 font-semibold transition-colors duration-200 ${
              day === i + 1 ? "bg-sunrise text-on-sunrise" : "bg-surface ring-1 ring-line"
            }`}
          >
            {today === i + 1 ? "Today" : name}
          </button>
        ))}
      </div>

      <h2 className="mt-8 font-display text-2xl font-bold">{days[day - 1]}</h2>
      {list.length ? (
        <ul className="mt-3 space-y-2">
          {list.map((l) => (
            <li key={l.id} className="flex items-center gap-4 rounded-2xl border-l-4 border-sunrise bg-surface py-3 pl-4">
              <p className="w-14 shrink-0 leading-tight">
                <span className="block font-semibold">{l.start}</span>
                <span className="block text-sm text-muted">{l.end}</span>
              </p>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-tight font-semibold">{l.course}</p>
                {l.venue ? (
                  <Link
                    href={`/map#find=${encodeURIComponent(l.venue)}`}
                    className="press inline-flex min-h-9 items-center gap-1.5 font-semibold text-sunrise-ink"
                  >
                    <MapPin aria-hidden size={16} /> {l.venue}
                  </Link>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={`Remove ${l.course}`}
                onClick={() => lessons.set((old) => old.filter((x) => x.id !== l.id))}
                className="grid size-11 shrink-0 place-items-center text-muted"
              >
                <X aria-hidden size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-lg text-muted">No classes added for {days[day - 1]}.</p>
      )}

      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add(new FormData(e.currentTarget));
          }}
          className="mt-6 grid gap-4 rounded-2xl bg-surface px-5 py-5"
        >
          <label className="font-semibold">
            Course
            <input name="course" required autoFocus maxLength={60} className={`${fieldClass} !bg-page`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="font-semibold">
              Starts
              <input name="start" type="time" required defaultValue="08:00" className={`${fieldClass} !bg-page`} />
            </label>
            <label className="font-semibold">
              Ends
              <input name="end" type="time" required defaultValue="10:00" className={`${fieldClass} !bg-page`} />
            </label>
          </div>
          <label className="font-semibold">
            Where
            <input name="venue" maxLength={60} className={`${fieldClass} !bg-page`} />
          </label>
          {problem ? <p role="alert">{problem}</p> : null}
          <div className="flex gap-2">
            <Button look="main" type="submit" className="flex-1">
              Save class
            </Button>
            <Button onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <Button className="mt-6" onClick={() => setAdding(true)}>
          <Plus aria-hidden size={18} /> Add a class on {days[day - 1]}
        </Button>
      )}
      <p className="mt-6 text-sm text-muted">Your timetable stays on this phone.</p>
    </>
  );
}
