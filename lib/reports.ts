// Map mistakes reported from the app ("Report a mistake"), kept for the founder to check on /admin.
// Stored in the same Upstash database as the phone lock (lib/lockstore.ts). Photos are kept apart
// from the list, so the list stays small. Only the last 500 reports are kept.
import { asRecord, run } from "@/lib/lockstore";

const LIST = "reports";
const PHOTOS = "reports:photo";
const DONE = "reports:done";

export const KINDS = {
  path: "A path or road is wrong",
  building: "A building or its name is wrong",
  missing: "Something is missing",
  other: "Something else",
} as const;
export type ReportKind = keyof typeof KINDS;

export type Report = {
  id: string;
  t: string; // when it was sent
  who: string; // whose code sent it
  kind: ReportKind;
  text: string;
  at: [number, number]; // the spot on the map: the place's pin, or where the ring was
  placeId?: string;
  placeName?: string;
  photo: boolean;
  done?: string; // when the founder marked it done
};

export async function addReport(report: Omit<Report, "id" | "t" | "photo">, photo?: string) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const full: Report = { ...report, id, t: new Date().toISOString(), photo: !!photo };
  await run([
    ["LPUSH", LIST, JSON.stringify(full)],
    ["LTRIM", LIST, 0, 499],
    ...(photo ? [["HSET", PHOTOS, id, photo]] : []),
  ]);
  return full;
}

export async function listReports(): Promise<Report[]> {
  const [list, done] = await run([
    ["LRANGE", LIST, 0, 499],
    ["HGETALL", DONE],
  ]);
  const finished = asRecord(done);
  return (Array.isArray(list) ? list : []).flatMap((json) => {
    try {
      const r = JSON.parse(String(json)) as Report;
      return [{ ...r, done: finished[r.id] }];
    } catch {
      return [];
    }
  });
}

export async function reportPhoto(id: string): Promise<string | null> {
  const [photo] = await run([["HGET", PHOTOS, id]]);
  return typeof photo === "string" ? photo : null;
}

// Done: kept in the list (greyed out), but its photo is deleted to free space.
export async function finishReport(id: string) {
  await run([
    ["HSET", DONE, id, new Date().toISOString()],
    ["HDEL", PHOTOS, id],
  ]);
}
