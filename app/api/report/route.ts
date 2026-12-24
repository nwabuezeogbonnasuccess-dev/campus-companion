// POST: anyone with a code sends a map mistake. GET ?photo=id and PATCH (mark done): the founder only.
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN } from "@/lib/access";
import { notifyFounder } from "@/lib/notify";
import { PASS_COOKIE, readPass } from "@/lib/pass";
import { addReport, finishReport, KINDS, reportPhoto, type ReportKind } from "@/lib/reports";

const no = (status: number) => NextResponse.json({ ok: false }, { status });
const who = async (request: NextRequest) => (await readPass(request.cookies.get(PASS_COOKIE)?.value))?.who;

// The ESUT map area, a little generous: a pin outside it is a mistake in the app, not on campus.
const onMap = (lng: number, lat: number) => lng > 7.5 && lng < 7.6 && lat > 6.27 && lat < 6.34;

export async function POST(request: NextRequest) {
  const sender = await who(request);
  if (!sender) return no(401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return no(400);
  const kind = String(body.kind) as ReportKind;
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 600) : "";
  const [lng, lat] = Array.isArray(body.at) ? body.at.map(Number) : [];
  const photo = typeof body.photo === "string" ? body.photo : undefined;
  if (!(kind in KINDS) || !text || !onMap(lng, lat)) return no(400);
  // The phone shrinks the photo to a small JPEG first (components/map/ReportForm.tsx).
  if (photo && (!photo.startsWith("data:image/jpeg;base64,") || photo.length > 700_000)) return no(400);

  const placeId = typeof body.placeId === "string" ? body.placeId.slice(0, 80) : undefined;
  const placeName = typeof body.placeName === "string" ? body.placeName.slice(0, 120) : undefined;
  await addReport({ who: sender, kind, text, at: [lng, lat], placeId, placeName }, photo);
  await notifyFounder("New map report", `${sender}: ${placeName ? `${placeName}: ` : ""}${text.slice(0, 120)}`).catch(
    () => {},
  );
  return NextResponse.json({ ok: true });
}

export async function GET(request: NextRequest) {
  if ((await who(request)) !== ADMIN) return no(403);
  const photo = await reportPhoto(request.nextUrl.searchParams.get("photo") ?? "");
  if (!photo) return no(404);
  const bytes = Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64");
  return new NextResponse(bytes, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: NextRequest) {
  if ((await who(request)) !== ADMIN) return no(403);
  const { id } = (await request.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== "string" || !id) return no(400);
  await finishReport(id);
  return NextResponse.json({ ok: true });
}
