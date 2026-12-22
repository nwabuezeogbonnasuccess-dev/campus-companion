// Checks a typed access code. A right code leaves a cookie that lets this phone in for a year.
import { NextResponse } from "next/server";
import { ACCESS_COOKIE, allowed, fingerprint } from "@/lib/access";

export async function POST(request: Request) {
  const { code } = (await request.json().catch(() => ({}))) as { code?: unknown };
  const hash = typeof code === "string" && code.length <= 40 ? await fingerprint(code) : "";
  if (!allowed(hash)) {
    await new Promise((wait) => setTimeout(wait, 800)); // slows down anyone guessing codes
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_COOKIE, hash, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
