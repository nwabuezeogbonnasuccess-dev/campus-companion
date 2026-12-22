"use client";

import { Plus, X } from "lucide-react";
import { Button, fieldClass } from "@/components/map/bits";
import { doneTasks, ownTasks, type Task } from "@/lib/student";

export const checklistGroups: { title: string; tasks: Task[] }[] = [
  {
    title: "Before you travel",
    tasks: [
      { id: "copies", text: "Make several photocopies of every admission and school document" },
      { id: "photos", text: "Take clear phone photos of them too, and keep a copy online" },
      { id: "passports", text: "Print extra passport photographs" },
      { id: "budget", text: "Write a budget for your first month, with something extra for surprises" },
      { id: "contact", text: "Write an emergency number on paper, in case your phone dies" },
    ],
  },
  {
    title: "Your first week",
    tasks: [
      { id: "department", text: "Find your department's office and ask what they need from you" },
      { id: "adviser", text: "Find out who your course adviser is" },
      { id: "rep", text: "Get your course rep's number and join the class group" },
      { id: "receipts", text: "Keep the receipt for every payment, and photograph it" },
      { id: "verify", text: "Confirm any payment request at the office before you send money" },
      { id: "walk", text: "Walk to your lecture halls once before lectures start" },
    ],
  },
  {
    title: "Settling in",
    tasks: [
      { id: "timetable", text: "Put your classes into the timetable" },
      { id: "clinic", text: "Find out where the clinic is before you need it" },
      { id: "study", text: "Try two or three places to read, and pick a favourite" },
      { id: "join", text: "Join one club, fellowship or team" },
      { id: "home", text: "Call home" },
    ],
  },
];

export function Checklist() {
  const done = doneTasks.use();
  const own = ownTasks.use();
  const all = [...checklistGroups.flatMap((g) => g.tasks), ...own];
  const count = all.filter((t) => done.includes(t.id)).length;

  const toggle = (id: string) => doneTasks.set((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));

  const item = (task: Task, mine = false) => (
    <li key={task.id} className="flex items-center">
      <label className="flex min-h-14 flex-1 cursor-pointer items-center gap-4 py-3">
        <input
          type="checkbox"
          checked={done.includes(task.id)}
          onChange={() => toggle(task.id)}
          className="size-6 shrink-0 accent-sunrise"
        />
        <span className={`text-lg ${done.includes(task.id) ? "text-muted line-through" : ""}`}>{task.text}</span>
      </label>
      {mine ? (
        <button
          type="button"
          aria-label={`Remove ${task.text}`}
          onClick={() => ownTasks.set((old) => old.filter((t) => t.id !== task.id))}
          className="grid size-11 place-items-center text-muted"
        >
          <X aria-hidden size={18} />
        </button>
      ) : null}
    </li>
  );

  return (
    <>
      <div className="mb-8">
        <p className="font-semibold">
          {count} of {all.length} done
        </p>
        <progress
          value={count}
          max={all.length}
          aria-label="Checklist progress"
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-sunrise [&::-webkit-progress-bar]:bg-surface [&::-webkit-progress-value]:bg-sunrise"
        />
      </div>
      {checklistGroups.map((g) => (
        <section key={g.title} className="mb-8">
          <h2 className="font-display text-xl font-bold">{g.title}</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">{g.tasks.map((t) => item(t))}</ul>
        </section>
      ))}
      <section>
        <h2 className="font-display text-xl font-bold">Your own</h2>
        {own.length ? (
          <ul className="mt-2 divide-y divide-line border-y border-line">{own.map((t) => item(t, true))}</ul>
        ) : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const text = String(new FormData(form).get("task")).trim();
            if (!text) return;
            ownTasks.set((old) => [...old, { id: `own-${Date.now()}`, text }]);
            form.reset();
          }}
          className="mt-3 flex items-end gap-2"
        >
          <label className="flex-1">
            <span className="sr-only">New task</span>
            <input name="task" required maxLength={120} placeholder="Add something to do" className={fieldClass} />
          </label>
          <Button type="submit" aria-label="Add task" className="px-4">
            <Plus aria-hidden size={20} />
          </Button>
        </form>
      </section>
    </>
  );
}
