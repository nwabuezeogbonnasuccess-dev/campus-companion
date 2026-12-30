// Meet a friend, on the server: one short-lived record per meet-up, in the same Upstash store as
// the reports (lib/lockstore.ts).
//
// What is kept, and for how long (privacy, founder's decision of 30 Dec 2026):
// - no names: the sender's name and the meeting place travel only inside the link, after the #,
//   which browsers never send to a server;
// - the walking friend's dot, only after they tap "I'm coming", and only their latest spot;
// - the sender's phone-alert address, if they allowed alerts.
// The record is deleted 5 minutes after the friend arrives or someone stops, and after 1 hour at most.
import { asRecord, run } from "@/lib/lockstore";

export type MeetStatus = "waiting" | "coming" | "close" | "arrived" | "stopped";
export type MeetState = { status: MeetStatus; at?: [number, number]; eta?: number; seen?: number };

const key = (id: string) => `meet:${id}`;
const HOUR = 60 * 60;
const AFTER_END = 5 * 60;

const token = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16)); // 128 random bits: can't be guessed
  return Buffer.from(bytes).toString("base64url");
};

export const validId = (id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{20,30}$/.test(id);

export async function createMeet(push?: string): Promise<{ id: string; host: string }> {
  const id = token();
  const host = token(); // only the sender's phone has this, so only it can end the meet-up
  const fields: (string | number)[] = ["status", "waiting", "host", host, "created", Date.now()];
  if (push) fields.push("push", push);
  await run([["HSET", key(id), ...fields], ["EXPIRE", key(id), HOUR]]);
  return { id, host };
}

async function read(id: string): Promise<Record<string, string> | null> {
  const [flat] = await run([["HGETALL", key(id)]]);
  const r = asRecord(flat);
  return r.status ? r : null;
}

export async function meetState(id: string): Promise<MeetState | null> {
  const r = await read(id);
  if (!r) return null;
  return {
    status: r.status as MeetStatus,
    at: r.at ? (JSON.parse(r.at) as [number, number]) : undefined,
    eta: r.eta ? Number(r.eta) : undefined,
    seen: r.seen ? Number(r.seen) : undefined,
  };
}

// The walking friend's phone reports in. Returns the status before, so the caller can send an alert
// only when it changes, and the sender's alert address.
export async function reportWalker(
  id: string,
  next: { status: MeetStatus; at?: [number, number]; eta?: number },
): Promise<{ before: MeetStatus; push?: string } | null> {
  const r = await read(id);
  if (!r) return null;
  const before = r.status as MeetStatus;
  if (before === "arrived" || before === "stopped") return { before };
  const ended = next.status === "arrived" || next.status === "stopped";
  const commands: (string | number)[][] = [["HSET", key(id), "status", next.status, "seen", Date.now()]];
  if (ended) commands.push(["HDEL", key(id), "at", "eta"], ["EXPIRE", key(id), AFTER_END]);
  else if (next.at) commands.push(["HSET", key(id), "at", JSON.stringify(next.at), "eta", Math.round(next.eta ?? 0)]);
  await run(commands);
  return { before, push: r.push };
}

export async function endMeet(id: string, host: string): Promise<boolean> {
  const r = await read(id);
  if (!r || r.host !== host) return false;
  await run([["DEL", key(id)]]);
  return true;
}
