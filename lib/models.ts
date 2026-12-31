// Draws our real 3D buildings inside the map. MapLibre lets us add a "custom layer":
// each time it draws the map, it hands us the same canvas and we add our buildings,
// drawn by Three.js (a 3D drawing library). Downloaded only after the map is showing.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { MercatorCoordinate, type CustomLayerInterface, type Map as MapLibreMap } from "maplibre-gl";
import type { BuildingModel, Coat } from "@/content/models";
import { brand } from "@/lib/brand";
import { footprintOf, polygonsOf } from "@/lib/footprint";
import { daylightAt } from "@/lib/daylight";
import { loadTrees, makeTrees } from "@/lib/nature";

const NO_SHADOW = new Set(["glass", "paper", "foot"]); // too thin or flat to cast a shadow
// Parts thinner than a screen pixel from afar. Drawn there, they flicker as the map moves.
const FINE = new Set(["frame", "bars", "gate", "paper", "edge", "post", "pipe", "lamp", "wood", "steel"]);
const FINE_FROM_ZOOM = 17.6;
const TREES_FROM_ZOOM = 14.8; // further out, trees are specks and only cost speed
const SHADOW_SIZES = [110, 220, 450]; // fixed shadow sizes, so shadows never creep while zooming
const LIGHT_EVERY = 5 * 60_000; // the sun moves about a degree every four minutes: check it every five

// Writes a faculty's name on its board above the entrance.
function signOf({ lines, board, ink }: Coat["sign"]) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = board;
  pen.fillRect(0, 0, 512, 128);
  pen.fillStyle = ink;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  lines.forEach((line, i) => {
    let size = Math.min(80, (128 / lines.length) * 0.72);
    do pen.font = `bold ${size--}px Arial, sans-serif`;
    while (pen.measureText(line).width > 480);
    pen.fillText(line, 256, (128 * (i + 0.5)) / lines.length);
  });
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

// Which part of the shared faculty design takes which of the faculty's colours.
function colourOf(part: string, coat: Coat): string | null {
  if (part === "pink" || part === "pinkpipe" || part === "louvre") return coat.wall;
  if (part === "under") return coat.wall;
  if (part === "ent") return coat.entrance;
  if (part === "band") return coat.band;
  if (part === "metal") return coat.roof;
  if (part === "metal2") return coat.hexRoof;
  return null;
}

// Gives a downloaded building its plain paint, its faculty's colours and sign, and shadows.
// Shared by the map and the walking view (lib/walk-scene.ts).
export function dress(building: THREE.Object3D, coat: Coat | undefined, glowColour: string, onFine?: (part: THREE.Mesh) => void) {
  building.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const old = part.material as THREE.MeshStandardMaterial;
    // A plainer paint: far less work for a phone, and it needs no reflections.
    part.material = new THREE.MeshLambertMaterial({
      color: (coat && colourOf(old.name, coat)) ?? old.color,
      map: coat && old.name === "sign" ? signOf(coat.sign) : old.map,
      vertexColors: old.vertexColors,
      transparent: old.transparent,
      side: THREE.DoubleSide,
      emissive: glowColour,
      emissiveIntensity: 0,
    });
    if (old.map) old.map.anisotropy = 8; // keeps roof lines crisp when seen at an angle
    part.castShadow = !NO_SHADOW.has(old.name);
    part.receiveShadow = true;
    if (FINE.has(old.name)) onFine?.(part);
  });
  return building;
}

// `onShown` is told about each building once it is ready, so its plain block can be hidden.
// If a file can't download, its block simply stays. `light` makes one building glow orange.
export type Footprint = GeoJSON.Feature<GeoJSON.Polygon, { placeId: string }>;
export type ModelLayer = CustomLayerInterface & {
  light: (placeId: string | null) => void;
  footprints: () => GeoJSON.FeatureCollection<GeoJSON.Polygon, { placeId: string }>; // for the flat map
};

export function modelLayer(models: BuildingModel[], onShown: (placeId: string) => void): ModelLayer {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const outlines: Footprint[] = []; // each building's shape from above, filled in as models load
  // Everything is placed in metres around one point, because map coordinates are too
  // coarse for a graphics chip to place a window frame.
  const middle = models.map((m) => m.at).reduce((s, p) => [s[0] + p[0] / models.length, s[1] + p[1] / models.length], [0, 0]);
  const origin = MercatorCoordinate.fromLngLat([middle[0], middle[1]]);
  const metre = origin.meterInMercatorCoordinateUnits();
  const toMap = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, 0)
    .scale(new THREE.Vector3(metre, -metre, metre))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

  // Light from the real sun over Agbani right now (lib/daylight.ts), checked every few minutes.
  const skyLight = new THREE.HemisphereLight("#fff6ea", "#c98a63", 1.9);
  scene.add(skyLight);
  const sun = new THREE.DirectionalLight("#fff0dc", 2.4);
  const toSun = new THREE.Vector3(-70, 95, 60).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun, sun.target);

  // Shadows are drawn once for the part of campus being looked at, then again only when
  // the student has moved well away from it. Near views get finer shadows.
  let lit = { x: 0, z: 0, reach: 0 };
  function aimSun(map: MapLibreMap) {
    if (!renderer) return;
    const at = MercatorCoordinate.fromLngLat(map.getCenter());
    const x = (at.x - origin.x) / metre;
    const z = (at.y - origin.y) / metre;
    const wanted = 200 * 2 ** (17.2 - map.getZoom());
    const reach = SHADOW_SIZES.find((size) => size >= wanted) ?? SHADOW_SIZES[SHADOW_SIZES.length - 1];
    if (reach === lit.reach && Math.hypot(x - lit.x, z - lit.z) < reach * 0.4) return;
    // Move the shadow area only in whole shadow pixels, so shadows don't shimmer when it moves.
    const step = (reach * 2) / 2048;
    lit = { x: Math.round(x / step) * step, z: Math.round(z / step) * step, reach };
    const view = sun.shadow.camera;
    const depth = reach * 2.2 + 40;
    sun.target.position.set(lit.x, 0, lit.z);
    sun.position.copy(toSun).multiplyScalar(depth / 2).add(sun.target.position);
    Object.assign(view, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: depth });
    view.updateProjectionMatrix();
    // Without these margins, roofs cast shadows on themselves and turn grey. The wider the
    // view, the coarser the shadows and the more margin they need.
    const coarse = reach / 110;
    sun.shadow.normalBias = 0.4 * coarse;
    sun.shadow.bias = (-1.1 * coarse) / depth;
    renderer.shadowMap.needsUpdate = true;
    map.triggerRepaint();
  }

  // An invisible floor that only shows the shadows falling on it.
  const shadowPaint = new THREE.ShadowMaterial({ opacity: 0.3, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1200, 48), shadowPaint);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  scene.add(floor);

  let renderer: THREE.WebGLRenderer | null = null;
  let clock: ReturnType<typeof setInterval> | undefined;

  // Sets the sun, sky light and shadows for this moment. Shadows are redrawn only when the light changed.
  function followSun(map: MapLibreMap) {
    const now = daylightAt();
    skyLight.color.set(now.sky.colour);
    skyLight.groundColor.set(now.sky.ground);
    skyLight.intensity = now.sky.strength;
    sun.color.set(now.sun.colour);
    sun.intensity = now.sun.strength;
    sun.castShadow = now.shadows;
    shadowPaint.opacity = 0.3 * Math.min(1, now.sun.strength / 2.4);
    toSun.set(...now.toSun);
    lit.reach = 0; // aim the shadows again from the new sun
    aimSun(map);
  }

  let zoom = 17;
  let fineShown = true;
  const fine: THREE.Object3D[] = [];
  let removed = false;
  let trees: THREE.Object3D | null = null;
  let chosen: string | null = null;
  const shown: [string, THREE.Object3D][] = []; // a building can come in more than one file, such as a porch added later

  // The chosen building keeps its own colours and glows a little.
  function glow() {
    for (const [id, building] of shown) { // every file of the chosen building lights up together
      building.traverse((part) => {
        if (part instanceof THREE.Mesh) (part.material as THREE.MeshLambertMaterial).emissiveIntensity = id === chosen ? 0.38 : 0;
      });
    }
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const files = new Map<string, Promise<THREE.Object3D>>(); // each file is downloaded once, however many buildings use it

  async function load(model: BuildingModel, repaint: () => void) {
    const file = files.get(model.file) ?? loader.loadAsync(model.file).then((it) => it.scene);
    files.set(model.file, file);
    const building = (await file).clone(); // the copies share one set of shapes in memory
    if (removed) return;
    dress(building, model.coat, brand.colors.sunrise, (part) => {
      fine.push(part);
      part.visible = fineShown;
    });
    const spot = MercatorCoordinate.fromLngLat(model.at);
    building.position.set((spot.x - origin.x) / metre, 0, (spot.y - origin.y) / metre);
    building.rotation.y = THREE.MathUtils.degToRad(model.turn);
    // Its outline from straight above, for the flat map (lib/footprint.ts). Worked out once, here,
    // while the building stands on its own, so the shape is exactly the 3D one.
    try {
      for (const polygon of polygonsOf(footprintOf(building))) {
        const lngLat = polygon.map((ring) => {
          const closed = ring.map(([x, z]) => new MercatorCoordinate(origin.x + x * metre, origin.y + z * metre).toLngLat().toArray() as [number, number]);
          return [...closed, closed[0]];
        });
        outlines.push({ type: "Feature", properties: { placeId: model.placeId }, geometry: { type: "Polygon", coordinates: lngLat } });
      }
    } catch {
      // No flat outline for this one: the flat map keeps its plain block instead.
    }
    scene.add(building);
    shown.push([model.placeId, building]);
    glow();
    if (renderer) renderer.shadowMap.needsUpdate = true;
    onShown(model.placeId);
    repaint();
  }

  return {
    footprints: () => ({ type: "FeatureCollection" as const, features: [...outlines] }),
    id: "models",
    type: "custom",
    renderingMode: "3d",
    light(placeId) {
      chosen = placeId;
      glow();
    },
    onAdd(map, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.autoUpdate = false; // buildings and sun stand still, so draw shadows only once
      followSun(map);
      clock = setInterval(() => followSun(map), LIGHT_EVERY);
      // Shadows are redrawn only once the map stops moving, never in the middle of a move.
      map.on("moveend", () => aimSun(map));
      zoom = map.getZoom();
      map.on("zoom", () => (zoom = map.getZoom()));
      // The buildings nearest to where the student is looking come first.
      const here = map.getCenter();
      const far = (m: BuildingModel) => Math.hypot(m.at[0] - here.lng, m.at[1] - here.lat);
      for (const model of [...models].sort((a, b) => far(a) - far(b))) load(model, () => map.triggerRepaint()).catch(() => {});
      // Trees and bushes come after the buildings. If the file can't download, the map simply has none.
      loadTrees().then((file) => {
        if (!file || removed) return;
        const from = MercatorCoordinate.fromLngLat(file.origin);
        const ox = (from.x - origin.x) / metre;
        const oz = (from.y - origin.y) / metre;
        trees = makeTrees(file, (east, north) => [ox + east, oz - north]);
        trees.visible = zoom >= TREES_FROM_ZOOM;
        scene.add(trees);
        if (renderer) renderer.shadowMap.needsUpdate = true;
        map.triggerRepaint();
      });
    },
    render(gl, { defaultProjectionData }) {
      if (!renderer) return;
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix as unknown as number[]).multiply(toMap);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      if (trees && trees.visible !== zoom >= TREES_FROM_ZOOM) {
        trees.visible = zoom >= TREES_FROM_ZOOM;
        renderer.shadowMap.needsUpdate = true;
      }
      const showFine = zoom >= FINE_FROM_ZOOM;
      if (showFine !== fineShown) {
        fineShown = showFine;
        for (const part of fine) part.visible = showFine;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.resetState();
      // Always draw to the map's current size: after the window is resized, the size
      // Three.js remembers is wrong and the buildings slide against the ground.
      renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      renderer.render(scene, camera);
      renderer.resetState();
    },
    onRemove() {
      removed = true;
      clearInterval(clock);
      scene.traverse((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        part.geometry.dispose();
        (part.material as THREE.MeshLambertMaterial).map?.dispose();
        (part.material as THREE.Material).dispose();
      });
      sun.shadow.map?.dispose();
      renderer?.dispose();
      renderer = null;
    },
  };
}
