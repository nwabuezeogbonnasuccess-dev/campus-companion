// The student's own tools: checklist, grades and timetable. All kept on this phone.
import { createStore } from "@/lib/store";

export type Task = { id: string; text: string };
export const doneTasks = createStore<string[]>("checklist-done", []);
export const ownTasks = createStore<Task[]>("checklist-own", []);

export type Course = { id: string; code: string; units: number; grade: string };
export type Grades = { points: Record<string, number>; courses: Course[]; pastUnits: number; pastCgpa: number };
// A scale many Nigerian universities use. ESUT's own scale isn't confirmed, so it can be changed.
export const usualPoints: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
export const grades = createStore<Grades>("grades", { points: usualPoints, courses: [], pastUnits: 0, pastCgpa: 0 });

export function gpaOf(courses: Course[], points: Record<string, number>) {
  const units = courses.reduce((sum, c) => sum + c.units, 0);
  const total = courses.reduce((sum, c) => sum + c.units * (points[c.grade] ?? 0), 0);
  return { units, total, gpa: units ? total / units : 0 };
}

export type Lesson = { id: string; day: number; start: string; end: string; course: string; venue: string }; // day: 1 = Monday
export const lessons = createStore<Lesson[]>("timetable", []);
export const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
