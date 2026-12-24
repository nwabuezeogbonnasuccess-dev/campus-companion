// The app tells the server which page was opened, so the founder's activity log stays complete
// (moving between pages inside the app doesn't load a new page from the server).
import { NextResponse, type NextRequest } from "next/server";
import { callerOf, visit } from "@/lib/lock";
import { PASS_COOKIE, readPass } from "@/lib/pass";

export async function POST(request: NextRequest) {
  const pass = await readPass(request.cookies.get(PASS_COOKIE)?.value);
  const { path } = (await request.json().catch(() => ({}))) as { path?: unknown };
  if (!pass || typeof path !== "string" || !path.startsWith("/") || path.length > 200) {
    return new NextResponse(null, { status: 204 });
  }
  await visit(pass.who, path, callerOf(request.headers)).catch(() => {});
  return new NextResponse(null, { status: 204 });
}
