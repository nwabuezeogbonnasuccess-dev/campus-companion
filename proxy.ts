// While the app is private, every page and file needs a pass from a right access code (lib/pass.ts),
// on the person's one phone (lib/lock.ts). Anyone else is sent to /unlock.
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN, stillListed } from "@/lib/access";
import { mayContinue } from "@/lib/lock";
import { PASS_COOKIE, readPass } from "@/lib/pass";

export async function proxy(request: NextRequest) {
  const pass = await readPass(request.cookies.get(PASS_COOKIE)?.value);
  const path = request.nextUrl.pathname;
  let ok = !!pass && stillListed(pass.who);

  // Files (map tiles, models, images) only need a valid pass. Pages also check the one-phone rule,
  // so a paused person is stopped at their next page.
  const isFile = /\.[a-z0-9]+$/i.test(path);
  if (ok && pass && !isFile) ok = await mayContinue(pass.who, pass.phone).catch(() => false);
  if (ok && path.startsWith("/admin") && pass?.who !== ADMIN) ok = false;
  if (ok) return NextResponse.next();

  const wantsPage = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html");
  if (!wantsPage) return new NextResponse("Private", { status: 401 });
  const unlock = new URL("/unlock", request.url);
  const back = path + request.nextUrl.search;
  if (back !== "/") unlock.searchParams.set("next", back);
  return NextResponse.redirect(unlock);
}

export const config = {
  // Open to everyone: the unlock page and its form, the update number (api/version), the app's own scripts and styles, and the icons,
  // so link previews and the home-screen icon still look right.
  matcher: [
    "/((?!unlock|api/unlock|api/version|_next/static|_next/image|icons/|icon.svg|apple-icon.png|manifest.webmanifest|favicon.ico).*)",
  ],
};
