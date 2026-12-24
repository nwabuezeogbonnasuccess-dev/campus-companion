// Checks a typed access code and the one-phone agreement. A right code on the person's own phone
// leaves a signed pass that lets this phone in for a year (see lib/lock.ts for the one-phone rule).
import { NextResponse, type NextRequest } from "next/server";
import { fingerprint, whoFor } from "@/lib/access";
import { callerOf, claim } from "@/lib/lock";
import { makePass, PASS_COOKIE, readPass } from "@/lib/pass";

export async function POST(request: NextRequest) {
  const { code, agreed } = (await request.json().catch(() => ({}))) as { code?: unknown; agreed?: unknown };
  if (agreed !== true) return NextResponse.json({ ok: false, why: "agree" }, { status: 400 });

  const hash = typeof code === "string" && code.length <= 40 ? await fingerprint(code) : "";
  const who = hash ? whoFor(hash) : undefined;
  if (!who) {
    await new Promise((wait) => setTimeout(wait, 800)); // slows down anyone guessing codes
    return NextResponse.json({ ok: false, why: "wrong" }, { status: 401 });
  }

  // The phone id this browser already has, if its old pass was for the same person.
  const old = await readPass(request.cookies.get(PASS_COOKIE)?.value);
  const result = await claim(who, old?.who === who ? old.phone : undefined, callerOf(request.headers));
  if (!result.ok) {
    return NextResponse.json({ ok: false, why: result.why }, { status: result.why === "paused" ? 403 : 503 });
  }

  const response = NextResponse.json({ ok: true, moved: !!result.moved });
  response.cookies.set(PASS_COOKIE, await makePass(who, result.phone), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  response.cookies.delete("cc_access"); // the old kind of pass, from before the one-phone rule
  return response;
}
