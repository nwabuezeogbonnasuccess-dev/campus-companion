// Small map maths. Campus is tiny compared with the Earth, so we treat it as flat:
// the error is a few centimetres, far less than a phone's GPS error.
export type LngLat = [number, number]; // longitude first, then latitude

const M_LAT = 111_320; // metres in one degree of latitude
const M_LNG = 111_320 * Math.cos((6.305 * Math.PI) / 180); // ...and of longitude, at Agbani

export function metresBetween(a: LngLat, b: LngLat): number {
  return Math.hypot((b[0] - a[0]) * M_LNG, (b[1] - a[1]) * M_LAT);
}

// Compass direction from a to b, in degrees: 0 = north, 90 = east.
export function bearing(a: LngLat, b: LngLat): number {
  const deg = (Math.atan2((b[0] - a[0]) * M_LNG, (b[1] - a[1]) * M_LAT) * 180) / Math.PI;
  return (deg + 360) % 360;
}

// How far you turn between two directions: negative = left, positive = right.
export function turnAngle(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

// The closest point to p on the straight line from a to b. t = how far along (0 to 1).
export function closestOnLine(p: LngLat, a: LngLat, b: LngLat): { point: LngLat; t: number; metres: number } {
  const dx = (b[0] - a[0]) * M_LNG;
  const dy = (b[1] - a[1]) * M_LAT;
  const px = (p[0] - a[0]) * M_LNG;
  const py = (p[1] - a[1]) * M_LAT;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / len2));
  const point: LngLat = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return { point, t, metres: metresBetween(p, point) };
}

// A circle as a map shape, used to show how unsure the GPS is.
export function circle(centre: LngLat, radius: number): LngLat[] {
  const ring: LngLat[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * 2 * Math.PI;
    ring.push([centre[0] + (Math.cos(a) * radius) / M_LNG, centre[1] + (Math.sin(a) * radius) / M_LAT]);
  }
  return ring;
}

export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.max(5, Math.round(metres / 5) * 5)} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}

export function formatMinutes(seconds: number): string {
  const min = Math.max(1, Math.round(seconds / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}
