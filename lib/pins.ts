// How each kind of place looks on the map: its own shape and colour (founder's choice, 30 Dec 2026:
// "the key is the filter"). The same shapes are drawn in the key strip (components/map/PlaceKey.tsx),
// so what you tap in the key is exactly what you see on the map.
//
// Shape AND colour AND a word in the key: never colour alone, so colour-blind students can tell them apart.
// Colours come from our palette in app/globals.css only (no green, purple or pink).
import type { Group } from "@/lib/places";

export type Shape = "circle" | "square" | "triangle" | "diamond" | "hexagon";

export const pinLook: Record<Group, { shape: Shape; colour: string; short: string }> = {
  academic: { shape: "circle", colour: "#F28C28", short: "Academic" }, // sunrise
  hostel: { shape: "square", colour: "#8FB8DE", short: "Hostels" }, // sky
  gate: { shape: "triangle", colour: "#FAF3E6", short: "Gates" }, // cream
  shops: { shape: "diamond", colour: "#B4602F", short: "Shops" }, // laterite
  facilities: { shape: "hexagon", colour: "#CFD6DA", short: "More" }, // haze
};

const OUTLINE = "#101B33"; // navy, so pale shapes still show on pale ground

// The outline of a shape inside a box of side `s`, as points (also used for the SVG in the key).
export function shapePoints(shape: Shape, s: number): [number, number][] {
  const c = s / 2;
  const r = s / 2;
  switch (shape) {
    case "square":
      return [[c - r * 0.82, c - r * 0.82], [c + r * 0.82, c - r * 0.82], [c + r * 0.82, c + r * 0.82], [c - r * 0.82, c + r * 0.82]];
    case "triangle":
      return [[c, c - r], [c + r * 0.95, c + r * 0.8], [c - r * 0.95, c + r * 0.8]];
    case "diamond":
      return [[c, c - r], [c + r, c], [c, c + r], [c - r, c]];
    case "hexagon":
      return Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        return [c + r * Math.cos(a), c + r * Math.sin(a)] as [number, number];
      });
    case "circle":
      return [];
  }
}

// Draws one pin for the map, at twice the size so it stays sharp on phone screens.
export function pinImage(group: Group): { width: number; height: number; data: Uint8ClampedArray } {
  const ratio = 2;
  const size = 22 * ratio;
  const pad = 3 * ratio; // room for the outline
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const { shape, colour } = pinLook[group];
  const inner = size - pad * 2;
  ctx.beginPath();
  if (shape === "circle") ctx.arc(size / 2, size / 2, inner / 2, 0, Math.PI * 2);
  else shapePoints(shape, inner).forEach(([x, y], i) => (i ? ctx.lineTo(x + pad, y + pad) : ctx.moveTo(x + pad, y + pad)));
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5 * ratio;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fill();
  return { width: size, height: size, data: ctx.getImageData(0, 0, size, size).data };
}

export const PIN_RATIO = 2;
