// The flat map's outline of each real 3D building: what the model covers when seen from straight above.
// Worked out on the phone when a model loads (lib/models.ts), so every new model gets its flat
// shape by itself, with exactly the same shape as in 3D (founder, 30 Dec 2026: OpenStreetMap
// outlines were too rough for buildings we have modelled).
//
// How: lay a fine grid (30 cm squares) over the building, mark every square a roof or floor covers,
// then walk around the edge of the marked squares and smooth the little steps into straight lines.
import * as THREE from "three";

const CELL = 0.3; // metres per grid square
const GROUND = 0.3; // parts lower than this (paving, steps, painted lines) are not building
const SMOOTH = 0.35; // metres: how far a smoothed edge may stray from the grid's steps
const SMALLEST = 3; // square metres: smaller bits (a lamp, a post) are left out

type XZ = [number, number]; // metres east, metres south of the map's model origin

// Rings in metres (outer rings and holes), around the object as it stands in the scene.
export function footprintOf(object: THREE.Object3D): XZ[][] {
  object.updateMatrixWorld(true);
  const tris: [XZ, XZ, XZ][] = [];
  const v = new THREE.Vector3();
  object.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return; // fine details hidden at this zoom still count
    const pos = part.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!pos) return;
    const index = part.geometry.getIndex();
    const count = index ? index.count : pos.count;
    const at = (i: number): [number, number, number] => {
      v.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(part.matrixWorld);
      return [v.x, v.y, v.z];
    };
    for (let i = 0; i + 2 < count; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2);
      if (Math.max(a[1], b[1], c[1]) < GROUND) continue;
      tris.push([[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]]);
    }
  });
  if (!tris.length) return [];

  // The grid, with one empty square all round so every edge can be walked.
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const t of tris) for (const [x, z] of t) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  minX -= CELL * 2; minZ -= CELL * 2;
  const w = Math.ceil((maxX - minX) / CELL) + 4;
  const h = Math.ceil((maxZ - minZ) / CELL) + 4;
  if (w * h > 4_000_000) return []; // something odd about this model: better no outline than a frozen phone
  let grid: Uint8Array = new Uint8Array(w * h);

  // Mark each square whose middle lies under a triangle seen from above.
  for (const [a, b, c] of tris) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-6) continue; // a wall seen edge-on covers nothing
    const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - minX) / CELL));
    const x1 = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0], c[0]) - minX) / CELL));
    const z0 = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) - minZ) / CELL));
    const z1 = Math.min(h - 1, Math.ceil((Math.max(a[1], b[1], c[1]) - minZ) / CELL));
    for (let gz = z0; gz <= z1; gz++) {
      const pz = minZ + (gz + 0.5) * CELL;
      for (let gx = x0; gx <= x1; gx++) {
        const px = minX + (gx + 0.5) * CELL;
        const s1 = (b[0] - a[0]) * (pz - a[1]) - (px - a[0]) * (b[1] - a[1]);
        const s2 = (c[0] - b[0]) * (pz - b[1]) - (px - b[0]) * (c[1] - b[1]);
        const s3 = (a[0] - c[0]) * (pz - c[1]) - (px - c[0]) * (a[1] - c[1]);
        if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) grid[gz * w + gx] = 1;
      }
    }
  }

  // Close hairline gaps between roof pieces: grow by one square, then shrink back.
  grid = shrink(grow(grid, w, h), w, h);

  // Walk the edges: each marked square's side that faces an empty square is one edge,
  // pointed so that the building is always on the same side. Then join edges into rings.
  const next = new Map<number, number[]>();
  const key = (x: number, z: number) => z * (w + 1) + x;
  const add = (x1: number, z1: number, x2: number, z2: number) => {
    const k = key(x1, z1);
    const list = next.get(k);
    if (list) list.push(key(x2, z2));
    else next.set(k, [key(x2, z2)]);
  };
  const full = (x: number, z: number) => x >= 0 && z >= 0 && x < w && z < h && grid[z * w + x] === 1;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    if (!full(x, z)) continue;
    if (!full(x, z - 1)) add(x, z, x + 1, z);
    if (!full(x + 1, z)) add(x + 1, z, x + 1, z + 1);
    if (!full(x, z + 1)) add(x + 1, z + 1, x, z + 1);
    if (!full(x - 1, z)) add(x, z + 1, x, z);
  }
  const rings: XZ[][] = [];
  for (const [start] of next) {
    while (next.get(start)?.length) {
      const ring: number[] = [start];
      let at = start;
      for (let guard = 0; guard < 1_000_000; guard++) {
        const outs = next.get(at)!;
        const to = outs.pop()!;
        if (!outs.length) next.delete(at);
        if (to === start) break;
        ring.push(to);
        at = to;
        if (!next.get(at)?.length) break; // a broken ring: stop rather than loop
      }
      const pts = ring.map((k): XZ => [minX + (k % (w + 1)) * CELL, minZ + Math.floor(k / (w + 1)) * CELL]);
      const smooth = simplify(pts, SMOOTH);
      if (smooth.length >= 3 && Math.abs(signedArea(smooth)) >= SMALLEST) rings.push(smooth);
    }
  }
  return rings;
}

function grow(g: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(g.length);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x;
    out[i] = g[i] || (x > 0 && g[i - 1]) || (x < w - 1 && g[i + 1]) || (z > 0 && g[i - w]) || (z < h - 1 && g[i + w]) ? 1 : 0;
  }
  return out;
}
function shrink(g: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(g.length);
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) {
    const i = z * w + x;
    out[i] = g[i] && g[i - 1] && g[i + 1] && g[i - w] && g[i + w] ? 1 : 0;
  }
  return out;
}

export function signedArea(ring: XZ[]): number {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  return s / 2;
}

// Douglas-Peucker on a closed ring: keeps the corners, drops the grid's little steps.
function simplify(ring: XZ[], tolerance: number): XZ[] {
  if (ring.length < 4) return ring;
  // Split the ring at its two points furthest apart, and simplify each half.
  let far = 0;
  let best = 0;
  ring.forEach(([x, z], i) => {
    const d = (x - ring[0][0]) ** 2 + (z - ring[0][1]) ** 2;
    if (d > best) [best, far] = [d, i];
  });
  const a = line(ring.slice(0, far + 1), tolerance);
  const b = line([...ring.slice(far), ring[0]], tolerance);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
function line(pts: XZ[], tolerance: number): XZ[] {
  if (pts.length < 3) return pts;
  const [ax, az] = pts[0];
  const [bx, bz] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, bz - az) || 1;
  let worst = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((bx - ax) * (az - pts[i][1]) - (ax - pts[i][0]) * (bz - az)) / len;
    if (d > worst) [worst, at] = [d, i];
  }
  if (worst <= tolerance) return [pts[0], pts[pts.length - 1]];
  return [...line(pts.slice(0, at + 1), tolerance).slice(0, -1), ...line(pts.slice(at), tolerance)];
}

// Outer rings each become one polygon, with the holes that lie inside them.
export function polygonsOf(rings: XZ[][]): XZ[][][] {
  if (!rings.length) return [];
  const biggest = rings.reduce((a, b) => (Math.abs(signedArea(b)) > Math.abs(signedArea(a)) ? b : a));
  const outerSign = Math.sign(signedArea(biggest));
  const outers = rings.filter((r) => Math.sign(signedArea(r)) === outerSign).map((r) => [r]);
  for (const hole of rings.filter((r) => Math.sign(signedArea(r)) !== outerSign)) {
    outers.find(([outer]) => inside(hole[0], outer))?.push(hole);
  }
  return outers;
}
function inside([x, z]: XZ, ring: XZ[]): boolean {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) yes = !yes;
  }
  return yes;
}
