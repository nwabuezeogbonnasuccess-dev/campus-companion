// Meet a friend (lib/meet.ts). Like every page, only people with an access code reach this (proxy.ts).
//   POST   start a meet-up: { push? } -> { id, host }
//   GET    ?id=  how the friend is getting on (the sender's phone asks every few seconds)
//   PATCH  the walking friend's phone: { id, status, at?, eta? }
//   DELETE the sender ends it: { id, host }
import { NextResponse, type NextRequest } from "next/server";
import { createMeet, endMeet, meetState, reportWalker, validId, type MeetStatus } from "@/lib/meet";
import { notifyPhone } from "@/lib/notify";

const no = (status: number) => NextResponse.json({ ok: false }, { status });
const onMap = (lng: number, lat: number) => lng > 7.5 && lng < 7.6 && lat > 6.27 && lat < 6.34;
const WALKER: MeetStatus[] = ["coming", "close", "arrived", "stopped"];

// What the sender's phone says when the friend's status changes. No names: the server never has them.
const ALERTS: Partial<Record<MeetStatus, [string, string]>> = {
  coming: ["Your friend is on the way", "Open the map to watch them come."],
  close: ["Your friend is nearly there", "About a minute away."],
  arrived: ["Your friend has arrived", "They're at the meeting spot."],
  stopped: ["Your friend stopped sharing", "They may still be coming. Give them a call."],
};

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { push?: unknown };
  const push = body.push && typeof body.push === "object" ? JSON.stringify(body.push).slice(0, 2000) : undefined;
  return NextResponse.json(await createMeet(push));
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!validId(id)) return no(400);
  const state = await meetState(id);
  return state ? NextResponse.json(state, { headers: { "Cache-Control": "no-store" } }) : no(404);
}

export async function PATCH(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !validId(body.id)) return no(400);
  const status = String(body.status) as MeetStatus;
  if (!WALKER.includes(status)) return no(400);
  let at: [number, number] | undefined;
  if (Array.isArray(body.at)) {
    const [lng, lat] = body.at.map(Number);
    if (!onMap(lng, lat)) return no(400); // only spots on campus are ever kept
    at = [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
  }
  const eta = Math.min(Math.max(Number(body.eta) || 0, 0), 3600);
  const done = await reportWalker(body.id, { status, at, eta });
  if (!done) return no(404);
  const alert = ALERTS[status];
  if (alert && done.before !== status && done.push) {
    await notifyPhone(JSON.parse(done.push), alert[0], alert[1], "/map#meet-watch");
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { id?: unknown; host?: unknown } | null;
  if (!body || !validId(body.id) || typeof body.host !== "string") return no(400);
  return (await endMeet(body.id, body.host)) ? NextResponse.json({ ok: true }) : no(404);
}
