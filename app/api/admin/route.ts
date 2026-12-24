// The founder's buttons on /admin: un-pause someone, or forget their phone so they can move to a new one.
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN, stillListed } from "@/lib/access";
import { resetPhone, unpause } from "@/lib/lock";
import { PASS_COOKIE, readPass } from "@/lib/pass";

export async function POST(request: NextRequest) {
  const pass = await readPass(request.cookies.get(PASS_COOKIE)?.value);
  if (pass?.who !== ADMIN) return NextResponse.json({ ok: false }, { status: 403 });
  const { action, who } = (await request.json().catch(() => ({}))) as { action?: unknown; who?: unknown };
  if (typeof who !== "string" || !stillListed(who) || who === ADMIN) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (action === "unpause") await unpause(who);
  else if (action === "reset") await resetPhone(who);
  else return NextResponse.json({ ok: false }, { status: 400 });
  return NextResponse.json({ ok: true });
}

// Lets the Settings page ask "is this the founder?", so it can show the Admin link to them alone.
export async function GET(request: NextRequest) {
  const pass = await readPass(request.cookies.get(PASS_COOKIE)?.value);
  return NextResponse.json({ admin: pass?.who === ADMIN }, { headers: { "Cache-Control": "private, no-store" } });
}
