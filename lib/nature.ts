// Trees and bushes for the 3D campus, used by the map (lib/models.ts) and by the
// first-person and Explore views (components/WalkView.tsx).
//
// WHERE each tree stands is an estimate: public/data/campus-trees.json was made from how green
// each 10 m patch of campus was on the Copernicus Sentinel-2 image of 19 Dec 2026.
// WHAT they look like comes from the founder's videos of 21 Dec 2026: dark mango trees, wide
// flat-topped "umbrella" trees, light feathery trees, oil palms and dry dusty bushes.
// Every kind is drawn many times from one shape (an "instanced" mesh), so thousands of trees
// cost the phone about as much as a handful of buildings.
import * as THREE from "three";

export type TreeFile = {
  origin: [number, number]; // longitude, latitude the positions are measured from
  kinds: string[];
  trees: [number, number, number, number, number, number][]; // x, y, kind, height, crown (decimetres), turn (degrees)
};

// Colours measured from frames of the 21 Dec videos.
const LEAF = {
  mango: ["#2f3f1d", "#3d4f24"],
  broad: ["#45532a", "#556236"],
  umbrella: ["#5a5a32", "#6b6a3c"],
  feathery: ["#6c7a43", "#7f8a50"],
  palm: ["#4b6428", "#5c7430"],
  bush: ["#6b5f3a", "#7a6b43"],
};
const BARK = "#3a2a1e";
const PALM_BARK = "#6e5f4c";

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

// Each kind is drawn 1 unit tall with a crown 1 unit wide (radius), then stretched per tree.
function shapeOf(kind: string): THREE.BufferGeometry {
  switch (kind) {
    case "mango": // dense, dark, rounded, low branching
      return merge([trunk(0.35, 0.09), paint(crown(1, 0.62, 0.62, 1), LEAF.mango[0], LEAF.mango[1])]);
    case "broad": // taller, two clumps
      return merge([
        trunk(0.5, 0.07),
        paint(crown(0.8, 0.55, 0.62, 2).translate(-0.25, 0, 0.1), LEAF.broad[0], LEAF.broad[1]),
        paint(crown(0.7, 0.55, 0.78, 3).translate(0.3, 0, -0.15), LEAF.broad[0], LEAF.broad[1]),
      ]);
    case "umbrella": // the wide flat-topped trees students sit under
      return merge([trunk(0.72, 0.06), paint(crown(1, 0.22, 0.84, 4), LEAF.umbrella[0], LEAF.umbrella[1])]);
    case "feathery": // light, airy trees by the paths
      return merge([trunk(0.45, 0.06), paint(crown(1, 0.75, 0.6, 5), LEAF.feathery[0], LEAF.feathery[1])]);
    case "palm": {
      const fronds: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const leaf = new THREE.BufferGeometry();
        const out = [Math.cos(a), Math.sin(a)];
        const side = [-Math.sin(a) * 0.14, Math.cos(a) * 0.14];
        // a drooping leaf: from the crown out to its tip, which hangs lower
        leaf.setAttribute(
          "position",
          new THREE.BufferAttribute(
            new Float32Array([
              0, 0.9, 0, out[0] * 0.55 + side[0], 0.97, out[1] * 0.55 + side[1], out[0] * 0.55 - side[0], 0.97, out[1] * 0.55 - side[1],
              out[0] * 0.55 + side[0], 0.97, out[1] * 0.55 + side[1], out[0], 0.72, out[1], out[0] * 0.55 - side[0], 0.97, out[1] * 0.55 - side[1],
            ]),
            3,
          ),
        );
        fronds.push(paint(leaf, LEAF.palm[0], LEAF.palm[1]));
      }
      return merge([trunk(0.92, 0.035, PALM_BARK), ...fronds]);
    }
    default: // dry, dusty bush
      return merge([paint(crown(1, 0.7, 0.45, 6), LEAF.bush[0], LEAF.bush[1])]);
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
    mesh.castShadow = kind !== "bush";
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
