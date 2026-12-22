// The eye-level campus, for the first-person and Explore views (components/WalkView.tsx).
// The same real buildings, ground, paths and trees as the map, seen from 1.6 m up, as if
// standing on campus. Downloaded only when a student opens one of these views.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BuildingModel } from "@/content/models";
import type { LngLat } from "@/lib/geo";
import { daylightAt, groundFolder } from "@/lib/daylight";
import { dress } from "@/lib/models";
import { loadTrees, makeTrees } from "@/lib/nature";
import type { PathsFile } from "@/lib/routing";

const EYE = 1.6; // metres: eye height of a standing student
const ORIGIN: LngLat = [7.539, 6.3052]; // everything is placed in metres around this point
const M_LAT = 110_574; // metres in one degree of latitude here
const M_LNG = 111_320 * Math.cos((ORIGIN[1] * Math.PI) / 180);
// x is metres east, z is metres south (Three.js looks down -z when facing north).
export const toLocal = ([lng, lat]: LngLat): [number, number] => [(lng - ORIGIN[0]) * M_LNG, -(lat - ORIGIN[1]) * M_LAT];
export const toLngLat = (x: number, z: number): LngLat => [ORIGIN[0] + x / M_LNG, ORIGIN[1] - z / M_LAT];

// The ground pictures painted for the map (public/ground). Close by they are too coarse, so a
// fine grain is laid over them, and roads and footpaths are drawn on top.
const GROUND = [
  { zoom: 16, west: 7.522, east: 7.562, south: 6.292, north: 6.322, y: -0.04 }, // all around, coarser
  { zoom: 17, west: 7.5235, east: 7.5515, south: 6.295, north: 6.3155, y: 0 }, // campus itself, finer
];
const ROAD = "#66626a";
const PATH = "#a9672f"; // red laterite footpath, measured from the videos
const BLOCK = "#d6c5ac"; // buildings we have not modelled yet: plain blocks, as on the map

export type Pose = { x: number; z: number; facing: number }; // facing: compass degrees, 0 = north
export type Label = { name: string; at: LngLat };

const tileX = (lng: number, z: number) => ((lng + 180) / 360) * 2 ** z;
const tileY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z;
};

function image(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null); // a missing picture leaves that square plain
    img.src = url;
  });
}

// A small square of grass-and-soil grain that repeats; its average is mid-grey, so it only
// adds texture and never changes the colour underneath.
function grain() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#808080";
  pen.fillRect(0, 0, size, size);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 2600; i++) {
    // short blades and specks of soil
    const v = Math.round(90 + random() * 80);
    pen.strokeStyle = `rgb(${v},${v},${v})`;
    pen.lineWidth = 1 + random() * 1.5;
    const x = random() * size;
    const y = random() * size;
    const a = random() * Math.PI;
    const l = 2 + random() * 9;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    pen.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

async function groundPiece(spec: (typeof GROUND)[number], paths: PathsFile | null, detail: THREE.Texture) {
  const { zoom } = spec;
  const x0 = Math.floor(tileX(spec.west, zoom));
  const x1 = Math.floor(tileX(spec.east, zoom));
  const y0 = Math.floor(tileY(spec.north, zoom));
  const y1 = Math.floor(tileY(spec.south, zoom));
  const canvas = document.createElement("canvas");
  canvas.width = (x1 - x0 + 1) * 256;
  canvas.height = (y1 - y0 + 1) * 256;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#8a6e4a"; // dry grass, under any square that fails to load
  pen.fillRect(0, 0, canvas.width, canvas.height);
  const jobs: Promise<void>[] = [];
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      jobs.push(image(`${groundFolder()}/${zoom}/${x}/${y}.webp?v=2`).then((img) => void (img && pen.drawImage(img, (x - x0) * 256, (y - y0) * 256))));
  await Promise.all(jobs);

  // Corners of the picture, in map degrees and then in local metres.
  const lngAt = (tx: number) => (tx / 2 ** zoom) * 360 - 180;
  const latAt = (ty: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / 2 ** zoom))) * 180) / Math.PI;
  const [west, north] = toLocal([lngAt(x0), latAt(y0)]);
  const [east, south] = toLocal([lngAt(x1 + 1), latAt(y1 + 1)]);
  const perPixel = (east - west) / canvas.width; // metres in one pixel

  if (paths) {
    const px = (p: LngLat): [number, number] => [(tileX(p[0], zoom) - x0) * 256, (tileY(p[1], zoom) - y0) * 256];
    const widths: Record<string, number> = { footpath: 1.6, track: 3, steps: 1.6, road: 6, "main road": 8 };
    pen.lineCap = pen.lineJoin = "round";
    for (const round of ["edge", "fill"] as const) {
      for (const [a, b, kind] of paths.links) {
        const name = paths.kinds[kind];
        const road = name === "road" || name === "main road";
        const w = Math.max(1, widths[name] / perPixel);
        pen.strokeStyle = round === "edge" ? (road ? "#4f4b52" : "#8f5326") : road ? ROAD : PATH;
        pen.lineWidth = round === "edge" ? w + Math.max(1, 0.6 / perPixel) : w;
        pen.beginPath();
        pen.moveTo(...px(paths.points[a]));
        pen.lineTo(...px(paths.points[b]));
        pen.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshLambertMaterial({ map: texture, transparent: false });
  const repeat = new THREE.Vector2((east - west) / 1.8, (south - north) / 1.8); // grain every 1.8 m
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: detail };
    shader.uniforms.grainRepeat = { value: repeat };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nuniform sampler2D grain;\nuniform vec2 grainRepeat;")
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), texture2D(grain, vMapUv * grainRepeat).rgb * 2.0, 0.55);",
      );
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(east - west, south - north), material);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set((west + east) / 2, spec.y, (north + south) / 2);
  plane.receiveShadow = true;
  return plane;
}

type Feature = { properties: { id: string; height?: number }; geometry: { type: string; coordinates: number[][][] | number[][][][] } };

// Buildings we have not modelled yet, as plain blocks of their real outline and height.
function blocks(features: Feature[], hidden: Set<string>) {
  const shapes: THREE.BufferGeometry[] = [];
  for (const f of features) {
    if (hidden.has(String(f.properties.id))) continue;
    const rings = f.geometry.type === "Polygon" ? [f.geometry.coordinates as number[][][]] : f.geometry.type === "MultiPolygon" ? (f.geometry.coordinates as number[][][][]) : [];
    for (const [outer] of rings) {
      const points = outer.map((p) => toLocal([p[0], p[1]]));
      if (Math.abs(points[0][0]) > 2600 || Math.abs(points[0][1]) > 2000) continue;
      const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
      if (Math.abs(THREE.ShapeUtils.area(shape.getPoints())) < 30) continue; // the map hides these too
      const solid = new THREE.ExtrudeGeometry(shape, { depth: f.properties.height || 3.5, bevelEnabled: false });
      solid.rotateX(-Math.PI / 2);
      shapes.push(solid.index ? solid.toNonIndexed() : solid);
    }
  }
  if (!shapes.length) return null;
  const mesh = new THREE.Mesh(mergeGeometries(shapes), new THREE.MeshLambertMaterial({ color: BLOCK, side: THREE.DoubleSide }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// A name floating over a building, drawn on a little canvas.
function nameTag(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const pen = canvas.getContext("2d")!;
  pen.font = "bold 40px Arial, sans-serif";
  const w = Math.min(500, pen.measureText(text).width + 48);
  pen.fillStyle = "rgba(16,27,51,0.85)";
  pen.beginPath();
  pen.roundRect((512 - w) / 2, 12, w, 72, 36);
  pen.fill();
  pen.fillStyle = "#faf3e6";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, 256, 49, 470);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false, fog: true }));
  tag.scale.set(15.9, 3, 1);
  return tag;
}

export type WalkScene = {
  setStick: (forward: number, right: number) => void; // from the on-screen stick or keys, -1 to 1
  setPace: (metresPerSecond: number) => void; // Explore's walking speed at full stick
  look: (turn: number, tilt: number) => void; // degrees
  goTo: (pose: Pose, smooth: boolean) => void;
  pose: () => Pose;
  dispose: () => void;
};

export function createWalkScene(
  canvas: HTMLCanvasElement,
  options: { start: Pose; models: BuildingModel[]; hidden: string[]; labels: Label[]; onMove: (pose: Pose) => void },
): WalkScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const sky = new THREE.Color();
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 140, 650); // haze: far things fade, as in the videos
  const camera = new THREE.PerspectiveCamera(68, 1, 0.3, 700);
  camera.rotation.order = "YXZ";

  const skyLight = new THREE.HemisphereLight("#f4f1ea", "#9a6a48", 1.6);
  scene.add(skyLight);
  const sun = new THREE.DirectionalLight("#fff1dc", 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 });
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const SUN = new THREE.Vector3(); // points at the real sun, 130 m away, like the map (lib/daylight.ts)

  let { x, z, facing } = options.start;
  let tilt = 0; // degrees, looking up (+) or down (-)
  let target: Pose | null = null; // where GPS says the student is; the camera glides there
  let stick = { forward: 0, right: 0 };
  let pace = 5; // metres a second at full stick, changed by the pace button
  let dirty = true;
  let litAt = { x: Infinity, z: Infinity };
  let stopped = false;

  // Things a walker can't pass through: buildings.
  const solids: THREE.Object3D[] = [];
  const ray = new THREE.Raycaster();
  ray.far = 0.8;

  // Sky colour, light and the sun's direction for this moment, checked every five minutes.
  function followSun() {
    const now = daylightAt();
    sky.set(now.skyColour);
    (scene.fog as THREE.Fog).color.copy(sky);
    skyLight.color.set(now.sky.colour);
    skyLight.groundColor.set(now.sky.ground);
    skyLight.intensity = now.sky.strength * 0.85;
    sun.color.set(now.sun.colour);
    sun.intensity = now.sun.strength * 0.96;
    sun.castShadow = now.shadows;
    SUN.set(...now.toSun).multiplyScalar(130);
    litAt = { x: Infinity, z: Infinity }; // aim the shadows again
    dirty = true;
  }
  followSun();
  const sunClock = setInterval(followSun, 5 * 60_000);

  function relight() {
    if (Math.hypot(x - litAt.x, z - litAt.z) < 25) return;
    litAt = { x: Math.round(x), z: Math.round(z) };
    sun.target.position.set(litAt.x, 0, litAt.z);
    sun.position.copy(SUN).add(sun.target.position);
    renderer.shadowMap.needsUpdate = true;
  }

  const UP = new THREE.Vector3(0, 1, 0);
  // Under a roof means inside a building (or under a porch). We only have the outside of
  // buildings, so a walker who ends up inside must be let out, never trapped.
  function underRoof(px: number, pz: number) {
    ray.set(new THREE.Vector3(px, 0.3, pz), UP);
    ray.far = 60;
    return ray.intersectObjects(solids, true).length > 0;
  }

  // Walled in on every side, like a closed courtyard: also a place to let the walker out of.
  function walledIn(px: number, pz: number) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ray.set(new THREE.Vector3(px, 1, pz), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      ray.far = 45;
      if (!ray.intersectObjects(solids, true).length) return false; // one open way out is enough
    }
    return true;
  }
  const trapped = (px: number, pz: number) => underRoof(px, pz) || walledIn(px, pz);

  // If the walker stands inside a building, move them to the nearest open ground,
  // searching outwards in rings of 2 m.
  function unstick() {
    if (!trapped(x, z)) return;
    for (let r = 2; r <= 120; r += 2) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const px = x + Math.cos(a) * r;
        const pz = z + Math.sin(a) * r;
        const clear = !underRoof(px + 1, pz) && !underRoof(px - 1, pz) && !underRoof(px, pz + 1) && !underRoof(px, pz - 1);
        if (clear && !trapped(px, pz)) {
          x = px;
          z = pz;
          dirty = true;
          return;
        }
      }
    }
  }

  // Walls stop the walker. The body is about half a metre wide, so three lines are checked
  // (middle, left and right shoulder) at three heights: thin gaps between parts of a model
  // can't be squeezed through. Inside a building or a closed courtyard nothing blocks, so the
  // way out is always open.
  function blocked(dx: number, dz: number) {
    const length = Math.hypot(dx, dz);
    if (!length || underRoof(x, z)) return false;
    const direction = new THREE.Vector3(dx / length, 0, dz / length);
    const side = new THREE.Vector3(-direction.z, 0, direction.x).multiplyScalar(0.28);
    for (const shoulder of [-1, 0, 1])
      for (const height of [0.35, 1.0, 1.6]) {
        ray.set(new THREE.Vector3(x + side.x * shoulder, height, z + side.z * shoulder), direction);
        ray.far = length + 0.45;
        if (ray.intersectObjects(solids, true).length) return !walledIn(x, z);
      }
    return false;
  }

  const timer = new THREE.Timer();
  function frame() {
    if (stopped) return;
    requestAnimationFrame(frame);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    if (target) {
      // Glide to the GPS position instead of jumping, so small GPS wobbles don't jolt the view.
      const k = 1 - Math.exp(-dt * 2.5);
      const turn = ((target.facing - facing + 540) % 360) - 180;
      if (Math.hypot(target.x - x, target.z - z) > 0.02 || Math.abs(turn) > 0.2) {
        x += (target.x - x) * k;
        z += (target.z - z) * k;
        facing = (facing + turn * k + 360) % 360;
        dirty = true;
      }
    } else if (stick.forward || stick.right) {
      const a = (facing * Math.PI) / 180;
      const dx = (Math.sin(a) * stick.forward + Math.cos(a) * stick.right) * pace * dt;
      const dz = (-Math.cos(a) * stick.forward + Math.sin(a) * stick.right) * pace * dt;
      // Slide along walls: try the whole step, then each half of it.
      if (!blocked(dx, dz)) {
        x += dx;
        z += dz;
      } else if (!blocked(dx, 0)) x += dx;
      else if (!blocked(0, dz)) z += dz;
      dirty = true;
    }
    if (!dirty) return; // nothing moved: let the phone rest
    dirty = false;
    camera.position.set(x, EYE, z);
    camera.rotation.set((tilt * Math.PI) / 180, (-facing * Math.PI) / 180, 0);
    relight();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    options.onMove({ x, z, facing });
  }
  const onResize = () => (dirty = true);
  window.addEventListener("resize", onResize);
  frame();

  const redraw = () => {
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  };

  // ---- Load everything; each piece appears as soon as it is ready ----
  const detail = grain();
  const pathsFile = fetch("/data/campus-paths.json")
    .then((r) => (r.ok ? (r.json() as Promise<PathsFile>) : null))
    .catch(() => null);
  for (const spec of GROUND)
    pathsFile.then((paths) => groundPiece(spec, spec.zoom === 17 ? paths : null, detail)).then((plane) => {
      if (stopped) return;
      scene.add(plane);
      redraw();
    });

  fetch("/data/campus-buildings.geojson")
    .then((r) => r.json())
    .then((data: { features: Feature[] }) => {
      const mesh = blocks(data.features, new Set(options.hidden));
      if (!mesh || stopped) return;
      scene.add(mesh);
      solids.push(mesh);
      unstick();
      redraw();
    })
    .catch(() => {});

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const files = new Map<string, Promise<THREE.Object3D>>();
  for (const model of options.models) {
    const file = files.get(model.file) ?? loader.loadAsync(model.file).then((it) => it.scene);
    files.set(model.file, file);
    file
      .then((original) => {
        if (stopped) return;
        const building = dress(original.clone(), model.coat, "#000000");
        const [bx, bz] = toLocal(model.at);
        building.position.set(bx, 0, bz);
        building.rotation.y = THREE.MathUtils.degToRad(model.turn);
        scene.add(building);
        solids.push(building);
        building.updateMatrixWorld(true);
        if (Math.hypot(bx - x, bz - z) < 150) unstick(); // only a nearby building can be around the walker
        redraw();
      })
      .catch(() => {});
  }

  loadTrees().then((file) => {
    if (!file || stopped) return;
    const [ox, oz] = toLocal(file.origin);
    scene.add(makeTrees(file, (east, north) => [ox + east, oz - north], 250));
    redraw();
  });

  for (const { name, at } of options.labels) {
    const tag = nameTag(name);
    const [lx, lz] = toLocal(at);
    tag.position.set(lx, 16, lz);
    scene.add(tag);
  }

  return {
    setPace(metresPerSecond) {
      pace = metresPerSecond;
    },
    setStick(forward, right) {
      stick = { forward, right };
    },
    look(turn, up) {
      facing = (facing + turn + 360) % 360;
      tilt = Math.max(-60, Math.min(60, tilt + up));
      if (target) target.facing = facing; // looking around by hand wins over the compass for now
      dirty = true;
    },
    goTo(pose, smooth) {
      if (smooth) target = pose;
      else {
        target = null;
        ({ x, z, facing } = pose);
        dirty = true;
      }
    },
    pose: () => ({ x, z, facing }),
    dispose() {
      clearInterval(sunClock);
      stopped = true;
      window.removeEventListener("resize", onResize);
      scene.traverse((part) => {
        if (part instanceof THREE.Mesh || part instanceof THREE.Sprite) {
          part.geometry.dispose();
          const material = part.material as THREE.MeshLambertMaterial;
          material.map?.dispose();
          material.dispose();
        }
      });
      detail.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
