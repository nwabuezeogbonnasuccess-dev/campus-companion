"use client";

import { Plus, X } from "lucide-react";
import { Button, fieldClass } from "@/components/map/bits";
import { gpaOf, grades, usualPoints, type Course } from "@/lib/student";

const clamp = (value: string, min: number, max: number) => Math.min(max, Math.max(min, Number(value) || 0));

export function GpaCalculator() {
  const saved = grades.use();
  const { points, courses, pastUnits, pastCgpa } = saved;
  const { units, total, gpa } = gpaOf(courses, points);
  const allUnits = units + pastUnits;
  const cgpa = allUnits ? (total + pastUnits * pastCgpa) / allUnits : 0;
  const top = Math.max(...Object.values(points));

  const change = (id: string, part: Partial<Course>) =>
    grades.set((g) => ({ ...g, courses: g.courses.map((c) => (c.id === id ? { ...c, ...part } : c)) }));

  return (
    <>
      <div aria-live="polite" className="flex gap-10 rounded-2xl bg-surface px-5 py-5">
        <div>
          <p className="text-muted">This semester</p>
          <p className="font-display text-4xl font-extrabold">{units ? gpa.toFixed(2) : "0.00"}</p>
          <p className="text-sm text-muted">{units} units</p>
        </div>
        {pastUnits ? (
          <div>
            <p className="text-muted">Overall CGPA</p>
            <p className="font-display text-4xl font-extrabold">{cgpa.toFixed(2)}</p>
            <p className="text-sm text-muted">{allUnits} units</p>
          </div>
        ) : null}
      </div>

      <h2 className="mt-8 font-display text-xl font-bold">Courses</h2>
      {courses.length ? (
        <ul className="mt-2 grid gap-3">
          {courses.map((c) => (
            <li key={c.id} className="flex items-end gap-2">
              <label className="min-w-0 flex-1 text-sm text-muted">
                Course
                <input
                  value={c.code}
                  maxLength={20}
                  onChange={(e) => change(c.id, { code: e.target.value })}
                  className={fieldClass}
                />
              </label>
              <label className="w-18 text-sm text-muted">
                Units
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={20}
                  value={c.units || ""}
                  onChange={(e) => change(c.id, { units: clamp(e.target.value, 0, 20) })}
                  className={fieldClass}
                />
              </label>
              <label className="w-20 text-sm text-muted">
                Grade
                <select value={c.grade} onChange={(e) => change(c.id, { grade: e.target.value })} className={fieldClass}>
                  {Object.keys(points).map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-label={`Remove ${c.code || "course"}`}
                onClick={() => grades.set((g) => ({ ...g, courses: g.courses.filter((x) => x.id !== c.id) }))}
                className="grid h-12 w-9 place-items-center text-muted"
              >
                <X aria-hidden size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-muted">Add each course with its units and the grade you got, or hope to get.</p>
      )}
      <Button
        className="mt-4"
        onClick={() =>
          grades.set((g) => ({
            ...g,
            courses: [...g.courses, { id: `c-${Date.now()}`, code: "", units: 2, grade: "A" }],
          }))
        }
      >
        <Plus aria-hidden size={18} /> Add course
      </Button>

      <h2 className="mt-10 font-display text-xl font-bold">Earlier semesters</h2>
      <p className="mt-1 text-muted">Leave these empty in your first semester.</p>
      <div className="mt-2 grid max-w-sm grid-cols-2 gap-3">
        <label className="text-sm text-muted">
          CGPA so far
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min={0}
            max={top}
            defaultValue={pastCgpa || ""}
            key={`cgpa-${pastUnits === 0 && pastCgpa === 0}`}
            onBlur={(e) => grades.set((g) => ({ ...g, pastCgpa: clamp(e.target.value, 0, top) }))}
            className={fieldClass}
          />
        </label>
        <label className="text-sm text-muted">
          Units so far
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={400}
            value={pastUnits || ""}
            onChange={(e) => grades.set((g) => ({ ...g, pastUnits: clamp(e.target.value, 0, 400) }))}
            className={fieldClass}
          />
        </label>
      </div>

      <details className="mt-10 rounded-2xl bg-surface px-5 py-4">
        <summary className="cursor-pointer font-display text-lg font-bold">Points for each grade</summary>
        <p className="mt-2 text-muted">
          This is a scale many Nigerian universities use. We haven&apos;t confirmed ESUT&apos;s, so check your handbook and
          change it here if it differs.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {Object.entries(points).map(([g, p]) => (
            <label key={g} className="text-sm text-muted">
              {g}
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={10}
                value={p}
                onChange={(e) =>
                  grades.set((old) => ({ ...old, points: { ...old.points, [g]: clamp(e.target.value, 0, 10) } }))
                }
                className={`${fieldClass} !bg-page`}
              />
            </label>
          ))}
        </div>
        <Button className="mt-4" onClick={() => grades.set((g) => ({ ...g, points: usualPoints }))}>
          Put back the usual scale
        </Button>
      </details>
      <p className="mt-6 text-sm text-muted">Your grades stay on this phone.</p>
    </>
  );
}
