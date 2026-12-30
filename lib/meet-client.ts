// Meet a friend, on the phone. The server side is lib/meet.ts.
//
// The link carries everything the friend needs after the # (so no server ever sees it):
// the meet-up's random id, the sender's name, and the meeting spot with its name.
import type { LngLat } from "@/lib/geo";
import { createStore } from "@/lib/store";
import type { MeetState } from "@/lib/meet";

export type Invite = { id: string; from: string; spot: string; at: LngLat; placeId?: string };

// The meet-up this phone started, so the sender can close the map and come back to it.
export type HostedMeet = Invite & { host: string; friend: string; started: number };
export const hostedMeet = createStore<HostedMeet | null>("meet-hosted", null);

// The meet-up this phone is walking to, while it shares its dot.
export const walkingMeet = createStore<Invite | null>("meet-walking", null);

export const MEET_HOURS = 1; // the server forgets a meet-up after this long

export function inviteLink(i: Invite): string {
  const q = new URLSearchParams({ i: i.id, f: i.from, n: i.spot, at: `${i.at[0].toFixed(6)},${i.at[1].toFixed(6)}` });
  if (i.placeId) q.set("p", i.placeId);
  return `${window.location.origin}/map#meet=${encodeURIComponent(q.toString())}`;
}

// The other half: what panelFromHash finds after "#meet=". Returns null for a broken link.
export function readInvite(value: string): Invite | null {
  const q = new URLSearchParams(value);
  const [lng, lat] = (q.get("at") ?? "").split(",").map(Number);
  const id = q.get("i") ?? "";
  if (!/^[A-Za-z0-9_-]{20,30}$/.test(id) || !Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  return {
    id,
    from: (q.get("f") ?? "A friend").slice(0, 40),
    spot: (q.get("n") ?? "the meeting spot").slice(0, 80),
    at: [lng, lat],
    placeId: q.get("p") ?? undefined,
  };
}

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const keyBytes = (base64: string) => {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

// Asks once whether this phone may show alerts, for "your friend is on the way". Never required:
// without alerts the sender still sees the friend move while the map is open.
export async function alertAddress(): Promise<PushSubscriptionJSON | undefined> {
  try {
    if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return undefined;
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return undefined; // no service worker (for example while developing): don't even ask
    if ((await Notification.requestPermission()) !== "granted") return undefined;
    const old = await registration.pushManager.getSubscription();
    const sub = old ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }));
    return sub.toJSON();
  } catch {
    return undefined;
  }
}

const send = (method: string, body: unknown) =>
  fetch("/api/meet", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export async function startMeet(push?: PushSubscriptionJSON): Promise<{ id: string; host: string }> {
  const res = await send("POST", { push });
  if (!res.ok) throw new Error("Could not start");
  return res.json();
}

export async function checkMeet(id: string): Promise<MeetState | null> {
  const res = await fetch(`/api/meet?id=${encodeURIComponent(id)}`, { cache: "no-store" });
  return res.ok ? res.json() : null;
}

export const reportWalk = (id: string, status: MeetState["status"], at?: LngLat, eta?: number) =>
  send("PATCH", { id, status, at, eta }).catch(() => undefined);

export const endHostedMeet = (id: string, host: string) => send("DELETE", { id, host }).catch(() => undefined);
