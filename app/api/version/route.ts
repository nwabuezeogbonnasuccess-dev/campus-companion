// Public: says only which update is live (the short commit id Vercel built), so a push can be
// checked without an access code. It shows nothing about the map or the people using it.
export function GET() {
  const live = (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7);
  return Response.json({ live }, { headers: { "Cache-Control": "no-store" } });
}
