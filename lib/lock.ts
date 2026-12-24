// One code, one phone at a time. Signing in somewhere new moves the code there and signs the old
// place out, so sharing a code just keeps kicking the owner out. One move a week is free (a new
// browser, the iPhone home-screen app, a new phone); a second move within 7 days pauses the person
// until the founder looks at it in /admin. Every page visit is written to a log only the founder reads.
import { ADMIN } from "@/lib/access";
import { asRecord, run, storeReady } from "@/lib/lockstore";
import { notifyFounder } from "@/lib/notify";
import { newPhoneId, scramble } from "@/lib/pass";

export const FREE_MOVE_DAYS = 7;

export type Person = {
  phone?: string; // the id of the place this code works right now
  since?: string; // when the code first got a phone
  device?: string; // a short description of that place ("Android · Chrome · SM-A245F")
  net?: string; // scrambled marker of the internet connection it signed in from
  lastMove?: string; // when the code last moved to a new place
  movedFrom?: string; // the place it moved away from
  status?: "active" | "paused";
  pausedAt?: string;
  reason?: string;
  last?: string; // last visit
};

export type LogEntry = { t: string; who: string; kind: string; path?: string; device?: string; net?: string };

// What the request says about the phone it came from.
export type Caller = { userAgent: string | null; model: string | null; ip: string | null };

export function callerOf(headers: Headers): Caller {
  const model = headers.get("sec-ch-ua-model")?.replace(/"/g, "").trim() || null;
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || null;
  return { userAgent: headers.get("user-agent"), model, ip };
}

const key = (who: string) => `lock:${who}`;
const LOG = "lock:log";
const LOG_SIZE = 2000;

// A rough, readable name for a phone, from what the browser says about itself.
export function describe({ userAgent, model }: Pick<Caller, "userAgent" | "model">): string {
  const ua = userAgent ?? "";
  const system = /iPhone|iPad/.test(ua)
    ? "iPhone"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS/.test(ua)
          ? "Mac"
          : "Unknown device";
  const browser = /EdgA?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /CriOS|Chrome\//.test(ua)
          ? "Chrome"
          : /FxiOS|Firefox\//.test(ua)
            ? "Firefox"
            : /Safari\//.test(ua)
              ? "Safari"
              : "browser";
  return [system, browser, model].filter(Boolean).join(" · ");
}

const now = () => new Date().toISOString();
const network = async (caller: Caller) => (caller.ip ? await scramble(caller.ip) : "unknown");

export async function getPerson(who: string): Promise<Person> {
  const [flat] = await run([["HGETALL", key(who)]]);
  return asRecord(flat) as Person;
}

export async function log(entry: Omit<LogEntry, "t">) {
  await run([
    ["LPUSH", LOG, JSON.stringify({ t: now(), ...entry })],
    ["LTRIM", LOG, 0, LOG_SIZE - 1],
  ]);
}

export async function readLog(count = 200): Promise<LogEntry[]> {
  const [rows] = await run([["LRANGE", LOG, 0, count - 1]]);
  return (Array.isArray(rows) ? rows : []).flatMap((row) => {
    try {
      return [JSON.parse(String(row)) as LogEntry];
    } catch {
      return [];
    }
  });
}

type Claim = { ok: true; phone: string; moved?: boolean } | { ok: false; why: "paused" | "unavailable" };

// A right code was typed. `phone` is the id this browser already has, if any.
export async function claim(who: string, phone: string | undefined, caller: Caller): Promise<Claim> {
  if (!storeReady) return { ok: false, why: "unavailable" };
  const device = describe(caller);
  const net = await network(caller);
  const person = await getPerson(who);

  if (who === ADMIN) {
    await log({ who, kind: "signed in", device, net });
    return { ok: true, phone: phone ?? newPhoneId() };
  }
  if (person.status === "paused") {
    await log({ who, kind: "refused (paused)", device, net });
    await notifyFounder(`${who} tried while paused`, `On ${device}.`).catch(() => {});
    return { ok: false, why: "paused" };
  }
  if (!person.phone) {
    const mine = newPhoneId();
    await run([["HSET", key(who), "phone", mine, "since", now(), "device", device, "net", net, "status", "active"]]);
    await log({ who, kind: "first phone", device, net });
    return { ok: true, phone: mine };
  }
  if (phone === person.phone) {
    await log({ who, kind: "signed in again", device, net });
    return { ok: true, phone };
  }

  // A new place. Free if the code hasn't moved in the last week; otherwise the person is paused.
  const sameNetwork = net !== "unknown" && net === person.net ? "same network" : "different network";
  const recentMove = person.lastMove && Date.now() - Date.parse(person.lastMove) < FREE_MOVE_DAYS * 864e5;
  if (recentMove) {
    const reason = `Second move within ${FREE_MOVE_DAYS} days: from ${person.device} to ${device} (${sameNetwork})`;
    await run([["HSET", key(who), "status", "paused", "pausedAt", now(), "reason", reason]]);
    recent.clear();
    await log({ who, kind: `SECOND MOVE THIS WEEK: paused (${sameNetwork})`, device, net });
    await notifyFounder(`${who} is paused`, `Second move this week, now on ${device} (${sameNetwork}).`).catch(() => {});
    return { ok: false, why: "paused" };
  }
  const mine = newPhoneId();
  await run([
    ["HSET", key(who), "phone", mine, "device", device, "net", net, "lastMove", now(), "movedFrom", person.device ?? "unknown"],
  ]);
  recent.clear();
  await log({ who, kind: `moved here, old place signed out (${sameNetwork})`, device, net });
  await notifyFounder(
    `${who}'s code moved`,
    `From ${person.device} to ${device} (${sameNetwork}). One more move this week pauses them.`,
  ).catch(() => {});
  return { ok: true, phone: mine, moved: true };
}

// Checked on page loads. A short memory keeps the app from asking the database on every click.
const recent = ((globalThis as { __ccLock?: Map<string, { ok: boolean; at: number }> }).__ccLock ??= new Map());

export async function mayContinue(who: string, phone: string): Promise<boolean> {
  if (!storeReady) return false;
  if (who === ADMIN) return true;
  const cached = recent.get(`${who}.${phone}`);
  if (cached && Date.now() - cached.at < 20_000) return cached.ok;
  const person = await getPerson(who);
  const ok = person.status !== "paused" && person.phone === phone;
  recent.set(`${who}.${phone}`, { ok, at: Date.now() });
  return ok;
}

export async function visit(who: string, path: string, caller: Caller) {
  await run([
    ["HSET", key(who), "last", now()],
    ["LPUSH", LOG, JSON.stringify({ t: now(), who, kind: "visit", path, device: describe(caller), net: await network(caller) })],
    ["LTRIM", LOG, 0, LOG_SIZE - 1],
  ]);
}

// Founder actions from /admin.
export async function unpause(who: string) {
  // Un-pausing also clears the last move, so the person can sign back in on their own phone.
  await run([["HSET", key(who), "status", "active"], ["HDEL", key(who), "pausedAt", "reason", "lastMove"]]);
  recent.clear();
  await log({ who, kind: "un-paused by founder" });
}

// Forget the phone, so the person's next sign-in becomes their (new) one phone.
export async function resetPhone(who: string) {
  await run([
    ["HDEL", key(who), "phone", "since", "device", "net", "lastMove", "movedFrom", "pausedAt", "reason"],
    ["HSET", key(who), "status", "active"],
  ]);
  recent.clear();
  await log({ who, kind: "phone reset by founder" });
}
