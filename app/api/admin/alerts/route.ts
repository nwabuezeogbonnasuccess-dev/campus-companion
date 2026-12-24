// Turns the founder's phone notifications on (POST, with the phone's push subscription) or off (DELETE).
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN } from "@/lib/access";
import { notifyFounder, removeAlertPhone, saveAlertPhone } from "@/lib/notify";
import { PASS_COOKIE, readPass } from "@/lib/pass";

async function founder(request: NextRequest) {
  return (await readPass(request.cookies.get(PASS_COOKIE)?.value))?.who === ADMIN;
}

export async function POST(request: NextRequest) {
  if (!(await founder(request))) return NextResponse.json({ ok: false }, { status: 403 });
  const { subscription } = (await request.json().catch(() => ({}))) as {
    subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  };
  const { endpoint, keys } = subscription ?? {};
  if (!endpoint?.startsWith("https://") || !keys?.p256dh || !keys?.auth) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  await saveAlertPhone({ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } });
  await notifyFounder("Alerts are on", "You'll be told here whenever a code moves or someone is paused.");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  if (!(await founder(request))) return NextResponse.json({ ok: false }, { status: 403 });
  const { endpoint } = (await request.json().catch(() => ({}))) as { endpoint?: string };
  if (endpoint) await removeAlertPhone(endpoint);
  return NextResponse.json({ ok: true });
}
