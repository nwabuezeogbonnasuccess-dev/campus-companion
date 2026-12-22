// Trees, palms and tall grass for the 3D campus, used by the map (lib/models.ts) and by the
// first-person and Explore views (components/WalkView.tsx).
//
// Only trees SEEN in the founder's videos of 21 Dec 2026 are drawn. Each is placed by eye from
// the frame it appears in, against the OpenStreetMap paths and the buildings around it, so it
// may be several metres off (scripts/nature/video_trees.py lists every tree with its video and
// time). No satellite picture is used for tree positions. Exact positions come later, from
// trees mapped on OpenStreetMap.
// WHAT they look like also comes from the videos: dark mango-type trees, wide flat-topped
// "umbrella" trees, light feathery trees, tall pale eucalyptus, oil palms, pawpaw, banana,
// trimmed hedges and the tall dry grass beside the bush paths.
// Every kind is drawn many times from one shape (an "instanced" mesh), so many trees cost the
// phone about as much as a handful of buildings.
import * as THREE from "three";

export type TreeFile = {
  origin: [number, number]; // longitude, latitude the positions are measured from
  kinds: string[];
  trees: [number, number, number, number, number, number][]; // x, y, kind, height, crown (decimetres), turn (degrees)
};

// Colours measured from frames of the 21 Dec videos.
const LEAF = {
  mango: ["#26361a", "#3b4d25"],
  broad: ["#3c4b25", "#5a6838"],
  umbrella: ["#4c5230", "#6a6c40"],
  feathery: ["#5f6e3a", "#83905a"],
  eucalyptus: ["#5d6650", "#8a917a"], // pale grey-green
  palm: ["#4b6428", "#6a7d38"],
  pawpaw: ["#4f6a2a", "#6f8a3a"],
  banana: ["#5a7a2c", "#7d9440"],
  hedge: ["#3f6326", "#5b8236"], // trimmed, watered: the greenest thing on campus
  grass: ["#7a6a3c", "#c2a26a"], // dry harmattan grass: green-brown at the foot, straw at the tips
};
const BARK = "#3a2a1e";

// Paints every corner of a shape one colour, a little lighter at the top so crowns look sunlit.
function paint(shape: THREE.BufferGeometry, dark: string, lightTop?: string) {
  const a = new THREE.Color(dark);
  const b = new THREE.Color(lightTop ?? dark);
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox!;
  const pos = shape.getAttribute("position");
  const colours = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - min.y) / (max.y - min.y || 1);
    c.copy(a).lerp(b, t * 0.8);
    colours.set([c.r, c.g, c.b], i * 3);
  }
  shape.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return shape;
}

// A lumpy ball, so crowns don't look like perfect spheres.
function crown(radius: number, squash: number, y: number, seed: number) {
  const ball = new THREE.IcosahedronGeometry(radius, 1);
  const pos = ball.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    // The wobble depends on where the corner is, so corners shared by two faces move together
    // and the crown stays closed.
    const [px, py, pz] = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => Math.round(v * 1000));
    const hash = Math.sin(px * 12.9898 + py * 78.233 + pz * 37.719 + seed * 4.1) * 43758.5453;
    const wobble = 1 + 0.32 * (hash - Math.floor(hash) - 0.5);
    pos.setXYZ(i, pos.getX(i) * wobble, pos.getY(i) * squash * wobble + y, pos.getZ(i) * wobble);
  }
  return ball.index ? ball.toNonIndexed() : ball;
}

function trunk(top: number, thick: number, colour = BARK) {
  const t = new THREE.CylinderGeometry(thick * 0.7, thick, top, 6, 1, true).toNonIndexed();
  t.translate(0, top / 2, 0);
  return paint(t, colour);
}

function merge(parts: THREE.BufferGeometry[]) {
  const count = parts.reduce((n, p) => n + p.getAttribute("position").count, 0);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  let at = 0;
  for (const p of parts) {
    position.set(p.getAttribute("position").array as Float32Array, at * 3);
    color.set(p.getAttribute("color").array as Float32Array, at * 3);
    at += p.getAttribute("position").count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(position, 3));
  out.setAttribute("color", new THREE.BufferAttribute(color, 3));
  out.computeVertexNormals();
  return out;
}

// A crown made of several leaf clumps instead of one ball, as real crowns are.
function clumps(kind: keyof typeof LEAF, list: [number, number, number, number][], squash: number, seed: number) {
  return list.map(([x, y, z, r], i) => paint(crown(r, squash, 0, seed + i).translate(x, y, z), LEAF[kind][0], LEAF[kind][1]));
}

// A branch from (x0,y0,z0) to (x1,y1,z1), so crowns sit on visible limbs.
function limb(from: THREE.Vector3, to: THREE.Vector3, thick: number, colour = BARK) {
  const length = from.distanceTo(to);
  const piece = new THREE.CylinderGeometry(thick * 0.6, thick, length, 5, 1, true).toNonIndexed();
  piece.translate(0, length / 2, 0);
  piece.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
  piece.translate(from.x, from.y, from.z);
  return paint(piece, colour);
}

// Long thin leaves fanning out from one point (palms, pawpaw, banana, grass blades).
function fan(count: number, at: number, reach: number, droop: number, width: number, kind: keyof typeof LEAF, lift = 0.1) {
  const leaves: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 2) * 0.3;
    const out = [Math.cos(a), Math.sin(a)];
    const side = [-Math.sin(a) * width, Math.cos(a) * width];
    const mid = reach * 0.55;
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([
          0, at, 0, out[0] * mid + side[0], at + lift, out[1] * mid + side[1], out[0] * mid - side[0], at + lift, out[1] * mid - side[1],
          out[0] * mid + side[0], at + lift, out[1] * mid + side[1], out[0] * reach, at - droop, out[1] * reach, out[0] * mid - side[0], at + lift, out[1] * mid - side[1],
        ]),
        3,
      ),
    );
    leaves.push(paint(leaf, LEAF[kind][0], LEAF[kind][1]));
  }
  return leaves;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// Each kind is drawn 1 unit tall with a crown 1 unit wide (radius), then stretched per tree.
function shapeOf(kind: string): THREE.BufferGeometry {
  switch (kind) {
    case "mango": // dense, dark, rounded, low branching: the big shade trees
      return merge([
        trunk(0.3, 0.07),
        limb(v(0, 0.25, 0), v(-0.4, 0.5, 0.1), 0.04),
        limb(v(0, 0.25, 0), v(0.35, 0.52, -0.2), 0.04),
        ...clumps("mango", [[0, 0.62, 0, 0.62], [-0.45, 0.55, 0.2, 0.5], [0.45, 0.56, -0.2, 0.5], [0.1, 0.55, 0.5, 0.45], [-0.1, 0.52, -0.5, 0.45], [0, 0.82, 0, 0.42]], 0.72, 1),
      ]);
    case "broad": // taller, open crown of separate clumps
      return merge([
        trunk(0.45, 0.06),
        limb(v(0, 0.4, 0), v(-0.45, 0.68, 0.15), 0.035),
        limb(v(0, 0.4, 0), v(0.4, 0.75, -0.2), 0.035),
        limb(v(0, 0.4, 0), v(0.05, 0.8, 0.4), 0.03),
        ...clumps("broad", [[-0.5, 0.72, 0.15, 0.42], [0.45, 0.78, -0.2, 0.4], [0.05, 0.85, 0.45, 0.36], [0, 0.88, -0.1, 0.4], [-0.15, 0.62, -0.45, 0.32]], 0.7, 11),
      ]);
    case "umbrella": // wide and flat-topped, in layers: the trees students sit under
      return merge([
        trunk(0.55, 0.05),
        limb(v(0, 0.5, 0), v(-0.6, 0.78, 0.1), 0.03),
        limb(v(0, 0.5, 0), v(0.55, 0.8, -0.15), 0.03),
        limb(v(0, 0.5, 0), v(0.05, 0.82, 0.6), 0.03),
        ...clumps("umbrella", [[0, 0.88, 0, 0.75], [-0.55, 0.82, 0.15, 0.5], [0.55, 0.84, -0.15, 0.5], [0.1, 0.8, 0.6, 0.45], [-0.1, 0.8, -0.6, 0.45]], 0.22, 21),
      ]);
    case "feathery": // light, airy, see-through crown
      return merge([
        trunk(0.5, 0.045),
        limb(v(0, 0.45, 0), v(-0.3, 0.75, 0.1), 0.025),
        limb(v(0, 0.45, 0), v(0.3, 0.8, -0.1), 0.025),
        ...clumps("feathery", [[-0.35, 0.78, 0.1, 0.3], [0.32, 0.84, -0.1, 0.3], [0, 0.92, 0.25, 0.26], [0.05, 0.7, -0.3, 0.26], [0, 0.97, 0, 0.22]], 0.6, 31),
      ]);
    case "eucalyptus": // tall pale trunk, thin crown high up
      return merge([
        trunk(0.7, 0.03, "#b7aa94"),
        ...clumps("eucalyptus", [[0, 0.82, 0, 0.4], [-0.25, 0.7, 0.1, 0.26], [0.2, 0.92, -0.1, 0.26]], 1.4, 41),
      ]);
    case "palm":
      return merge([trunk(0.92, 0.035, "#6e5f4c"), ...fan(10, 0.92, 1, 0.3, 0.14, "palm", 0.06)]);
    case "pawpaw": // thin trunk, a small umbrella of big leaves at the top
      return merge([trunk(0.9, 0.04, "#8b8064"), ...fan(8, 0.9, 1, 0.12, 0.3, "pawpaw", 0.08)]);
    case "banana": // a clump of wide leaves on short stems
      return merge([trunk(0.45, 0.07, "#6f7a3c"), ...fan(7, 0.45, 1, 0.1, 0.32, "banana", 0.45)]);
    case "hedge": // trimmed, boxy, by the main road
      return merge([paint(crown(1, 0.55, 0.5, 51), LEAF.hedge[0], LEAF.hedge[1])]);
    default: {
      // tall dry grass: a tuft of blades leaning outwards, as beside the bush paths
      const blades: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 40; i++) {
        const a = i * 2.39996; // spread evenly round the tuft
        const lean = 0.2 + (i % 6) * 0.1;
        const tall = 0.6 + ((i * 7) % 10) / 25;
        const foot = [Math.cos(a) * 0.12, Math.sin(a) * 0.12];
        const tip = [Math.cos(a) * lean, Math.sin(a) * lean];
        const side = [-Math.sin(a) * 0.05, Math.cos(a) * 0.05];
        const blade = new THREE.BufferGeometry();
        blade.setAttribute(
          "position",
          new THREE.BufferAttribute(
            new Float32Array([foot[0] + side[0], 0, foot[1] + side[1], foot[0] - side[0], 0, foot[1] - side[1], tip[0], tall, tip[1]]),
            3,
          ),
        );
        blades.push(paint(blade, LEAF.grass[0], LEAF.grass[1]));
      }
      return merge(blades);
    }
  }
}

// Builds all trees. `place` turns metres east and north of the file's origin into the scene's
// x and z, so the map and the walking view can each use their own coordinates.
// `patch` (metres) splits the trees into squares, so a walking view only draws the squares in
// front of it; 0 keeps each kind in one piece, which suits the map's view from above.
export function makeTrees(file: TreeFile, place: (east: number, north: number) => [number, number], patch = 0) {
  const group = new THREE.Group();
  group.name = "trees";
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const matrix = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color();
  const squares = new Map<string, TreeFile["trees"]>();
  for (const t of file.trees) {
    const key = patch ? `${t[2]}:${Math.floor(t[0] / 10 / patch)}:${Math.floor(t[1] / 10 / patch)}` : `${t[2]}`;
    squares.set(key, [...(squares.get(key) ?? []), t]);
  }
  const shapes = file.kinds.map(shapeOf);
  for (const mine of squares.values()) {
    const kind = file.kinds[mine[0][2]];
    const mesh = new THREE.InstancedMesh(shapes[mine[0][2]], material, mine.length);
    mine.forEach(([x, y, , h, r, turn], i) => {
      const [px, pz] = place(x / 10, y / 10);
      q.setFromAxisAngle(up, THREE.MathUtils.degToRad(turn));
      matrix.compose(new THREE.Vector3(px, 0, pz), q, new THREE.Vector3(r / 10, h / 10, r / 10));
      mesh.setMatrixAt(i, matrix);
      // no two trees quite the same shade
      const v = 0.86 + ((turn * 7919) % 100) / 360;
      mesh.setColorAt(i, tint.setRGB(v, v, v * 0.97));
    });
    mesh.castShadow = kind !== "grass";
    mesh.receiveShadow = true;
    if (patch) mesh.computeBoundingSphere(); // so squares out of sight are skipped
    else mesh.frustumCulled = false; // one piece covers the whole campus
    group.add(mesh);
  }
  return group;
}

export async function loadTrees(): Promise<TreeFile | null> {
  try {
    const res = await fetch("/data/campus-trees.json");
    return res.ok ? ((await res.json()) as TreeFile) : null;
  } catch {
    return null;
  }
}
