// Phone notifications for the founder: every time a code moves to a new phone or browser, and every
// pause. The founder turns them on once from /admin; each phone that did is saved in the lock's store.
// Needs NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (Vercel settings). Without them, nothing is sent.
import webpush from "web-push";
import { asRecord, run } from "@/lib/lockstore";

const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";
const KEY = "lock:alerts";
const ready = !!(PUBLIC && PRIVATE);
if (ready) webpush.setVapidDetails("https://campus-companion-alpha-ecru.vercel.app", PUBLIC, PRIVATE);

type Subscription = webpush.PushSubscription;

export async function saveAlertPhone(subscription: Subscription) {
  await run([["HSET", KEY, subscription.endpoint, JSON.stringify(subscription)]]);
}

export async function removeAlertPhone(endpoint: string) {
  await run([["HDEL", KEY, endpoint]]);
}

export async function alertPhones(): Promise<number> {
  const [flat] = await run([["HGETALL", KEY]]);
  return Object.keys(asRecord(flat)).length;
}

// One alert to one phone (Meet a friend). Quietly does nothing when alerts aren't set up or the phone said no.
export async function notifyPhone(subscription: Subscription, title: string, body: string, url: string) {
  if (!ready) return;
  await webpush.sendNotification(subscription, JSON.stringify({ title, body, url }), { TTL: 60 * 10 }).catch(() => {});
}

export const alertsReady = ready;

export async function notifyFounder(title: string, body: string) {
  if (!ready) return;
  const [flat] = await run([["HGETALL", KEY]]);
  const payload = JSON.stringify({ title, body, url: "/admin" });
  await Promise.all(
    Object.entries(asRecord(flat)).map(async ([endpoint, json]) => {
      try {
        await webpush.sendNotification(JSON.parse(json) as Subscription, payload, { TTL: 60 * 60 * 24 });
      } catch (error) {
        // The phone turned alerts off or the browser dropped them: forget that phone.
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await removeAlertPhone(endpoint);
      }
    }),
  );
}
