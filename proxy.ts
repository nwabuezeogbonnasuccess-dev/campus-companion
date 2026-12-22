// While the app is private, every page and file needs an access code (see lib/access.ts).
// Someone without one is sent to /unlock. Once they type their code, this phone remembers it for a year.
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, allowed } from "@/lib/access";

export function proxy(request: NextRequest) {
  if (allowed(request.cookies.get(ACCESS_COOKIE)?.value)) return NextResponse.next();
  const wantsPage = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html");
  if (!wantsPage) return new NextResponse("Private", { status: 401 });
  const unlock = new URL("/unlock", request.url);
  const back = request.nextUrl.pathname + request.nextUrl.search;
  if (back !== "/") unlock.searchParams.set("next", back);
  return NextResponse.redirect(unlock);
}

export const config = {
  // Open to everyone: the unlock page and its form, the app's own scripts and styles, and the icons,
  // so link previews and the home-screen icon still look right.
  matcher: [
    "/((?!unlock|api/unlock|_next/static|_next/image|icons/|icon.svg|apple-icon.png|manifest.webmanifest|favicon.ico).*)",
  ],
};
