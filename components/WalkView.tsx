"use client";

// Seeing campus at eye level, as if standing there. Two ways to use it:
// - Explore: walk anywhere with the stick (or arrow keys), no GPS needed. For freshers and
//   admission seekers who have never been to Agbani.
// - First person: the view follows the phone's GPS and compass while the student walks.
// The 3D engine (lib/walk-scene.ts) is downloaded only when this opens.
import { useEffect, useRef, useState } from "react";
import { Gauge, X } from "lucide-react";
import type { BuildingModel } from "@/content/models";
import { metresBetween, type LngLat } from "@/lib/geo";
import { gps, useGps } from "@/lib/location";
import { compassWord } from "@/lib/routing";
import type { Label, Pose, WalkScene } from "@/lib/walk-scene";

type Mode = "explore" | "gps";
// Explore's pace button. Faster than real walking on purpose: crossing campus on a screen at
// real speed is boring. Only Explore uses it; First person moves only as fast as you walk.
const PACES = [
  { name: "Walk", speed: 5 },
  { name: "Fast", speed: 12 },
  { name: "Fastest", speed: 25 },
];
const TURN_PER_PIXEL = 0.25; // degrees the view turns for each pixel a finger drags
const ON_CAMPUS_M = 1600; // further than this from the middle of campus, GPS can't place you on it

export function WalkView({
  start,
  models,
  hidden,
  labels,
  campusCentre,
  onClose,
}: {
  start: { at: LngLat; facing: number };
  models: BuildingModel[];
  hidden: string[]; // plain blocks replaced by real 3D buildings
  labels: Label[];
  campusCentre: LngLat;
  onClose: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<WalkScene | null>(null);
  const tools = useRef<typeof import("@/lib/walk-scene") | null>(null);
  const [mode, setMode] = useState<Mode>("explore");
  const [pace, setPace] = useState(0); // which of PACES
  const [where, setWhere] = useState<{ at: LngLat; facing: number }>(start);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const here = useGps();

  // Start the 3D scene once, where the map was looking.
  useEffect(() => {
    let scene: WalkScene | null = null;
    let cancelled = false;
    import("@/lib/walk-scene")
      .then((walk) => {
        if (cancelled || !canvas.current) return;
        tools.current = walk;
        const [x, z] = walk.toLocal(start.at);
        let last = 0;
        scene = walk.createWalkScene(canvas.current, {
          start: { x, z, facing: start.facing },
          models,
          hidden,
          labels,
          onMove: (pose: Pose) => {
            const now = performance.now();
            if (now - last < 250) return; // the words on screen don't need updating every frame
            last = now;
            setWhere({ at: walk.toLngLat(pose.x, pose.z), facing: pose.facing });
          },
        });
        engine.current = scene;
        setLoading(false);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      scene?.dispose();
      engine.current = null;
    };
    // Built once when the view opens; later changes to the props don't rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // First person: follow the GPS position and the compass.
  const fix = here.fix;
  const offCampus = fix ? metresBetween(fix.at, campusCentre) > ON_CAMPUS_M : false;
  useEffect(() => {
    if (mode !== "gps" || !fix || offCampus || !tools.current || !engine.current) return;
    const [x, z] = tools.current.toLocal(fix.at);
    engine.current.goTo({ x, z, facing: here.facing ?? engine.current.pose().facing }, true);
  }, [mode, fix, offCampus, here.facing]);

  function choose(next: Mode) {
    setMode(next);
    if (next === "gps") gps.start();
    else if (engine.current) engine.current.goTo(engine.current.pose(), false); // stop following GPS, stay put
  }

  // ---- Looking around: drag anywhere ----
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  function down(e: React.PointerEvent) {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function moveLook(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    engine.current?.look(-(e.clientX - d.x) * TURN_PER_PIXEL, (e.clientY - d.y) * TURN_PER_PIXEL);
    drag.current = { ...d, x: e.clientX, y: e.clientY };
  }
  const up = () => (drag.current = null);

  // ---- Keys on a computer: arrows or W A S D ----
  useEffect(() => {
    const held = new Set<string>();
    const apply = () => {
      const f = (held.has("w") || held.has("arrowup") ? 1 : 0) - (held.has("s") || held.has("arrowdown") ? 1 : 0);
      const r = (held.has("d") ? 1 : 0) - (held.has("a") ? 1 : 0);
      engine.current?.setStick(f, r);
    };
    let turning = 0;
    let spin = 0;
    const turn = () => {
      engine.current?.look(turning * 2, 0);
      spin = turning ? requestAnimationFrame(turn) : 0;
    };
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "escape") return onClose();
      if (!["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) return;
      e.preventDefault();
      if (e.type === "keydown") held.add(key);
      else held.delete(key);
      turning = (held.has("arrowright") ? 1 : 0) - (held.has("arrowleft") ? 1 : 0);
      if (turning && !spin) spin = requestAnimationFrame(turn);
      apply();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      cancelAnimationFrame(spin);
    };
  }, [onClose]);

  const near = labels
    .map((l) => ({ ...l, metres: metresBetween(l.at, where.at) }))
    .sort((a, b) => a.metres - b.metres)[0];

  let gpsNote: string | null = null;
  if (mode === "gps") {
    if (here.status === "denied") gpsNote = "Location is turned off for this app, so first person can't follow you. Explore still works.";
    else if (here.status === "unavailable") gpsNote = "This phone can't find its location right now. Explore still works.";
    else if (!fix) gpsNote = "Finding where you are…";
    else if (offCampus) gpsNote = "You're not on campus, so first person can't follow you yet. Explore works from anywhere.";
    else if (fix.accuracy > 25) gpsNote = `GPS is rough here (about ${Math.round(fix.accuracy)} m), so the view may be a few steps off.`;
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#d3d9dc]" role="dialog" aria-modal="true" aria-label="Walk around campus at eye level">
      <canvas
        ref={canvas}
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={down}
        onPointerMove={moveLook}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label="Campus seen at eye level. Drag to look around."
      />

      <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] flex items-start gap-2">
        <div className="flex rounded-full bg-surface p-1 shadow-xl ring-1 ring-line" role="radiogroup" aria-label="How to move">
          {(
            [
              ["explore", "Explore"],
              ["gps", "First person"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => choose(value)}
              className={`min-h-11 rounded-full px-4 font-semibold ${mode === value ? "bg-sunrise text-on-sunrise" : "text-ink"}`}
            >
              {text}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to the map"
          title="Back to the map"
          className="ml-auto grid size-12 place-items-center rounded-full bg-surface text-ink shadow-xl ring-1 ring-line"
        >
          <X aria-hidden size={22} />
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] flex flex-col items-start gap-2">
        <p className="rounded-full bg-page/90 px-3 py-1.5 text-sm font-semibold">
          Facing {compassWord(where.facing)}
          {near && near.metres < 120 ? ` · near ${near.name}` : ""}
        </p>
        {gpsNote ? <p className="max-w-sm rounded-2xl bg-surface px-4 py-3 shadow-xl ring-1 ring-line">{gpsNote}</p> : null}
        {loading && !failed ? <p className="rounded-full bg-page/90 px-3 py-1.5 text-sm">Loading campus…</p> : null}
        {failed ? (
          <p className="pointer-events-auto max-w-sm rounded-2xl bg-surface px-4 py-3 shadow-xl ring-1 ring-line">
            The walking view couldn&apos;t load. Check your connection and try again.
          </p>
        ) : null}
      </div>

      {mode === "explore" ? (
        <>
          <Stick onChange={(f, r) => engine.current?.setStick(f, r)} />
          <button
            type="button"
            onClick={() => {
              const next = (pace + 1) % PACES.length;
              setPace(next);
              engine.current?.setPace(PACES[next].speed);
            }}
            aria-label={`Walking pace: ${PACES[pace].name}. Tap to change.`}
            className="absolute bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+9rem)] left-6 flex min-h-12 items-center gap-2 rounded-full bg-surface px-4 font-semibold text-ink shadow-xl ring-1 ring-line"
          >
            <Gauge aria-hidden size={20} className="text-sunrise-ink" />
            {PACES[pace].name}
          </button>
        </>
      ) : null}

      <p className="pointer-events-none absolute right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-w-56 rounded-xl bg-page/85 px-3 py-2 text-right text-xs">
        Draft view. Only trees seen in our campus videos are shown so far, placed by eye, so some may be a few steps off.
      </p>
    </div>
  );
}

// The on-screen stick: push it the way you want to walk.
function Stick({ onChange }: { onChange: (forward: number, right: number) => void }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);
  const RADIUS = 44;

  function place(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    let x = e.clientX - (box.left + box.width / 2);
    let y = e.clientY - (box.top + box.height / 2);
    const length = Math.hypot(x, y);
    if (length > RADIUS) {
      x = (x / length) * RADIUS;
      y = (y / length) * RADIUS;
    }
    setKnob({ x, y });
    onChange(-y / RADIUS, x / RADIUS);
  }
  function release() {
    active.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  }

  return (
    <div
      className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-6 grid size-32 touch-none place-items-center rounded-full bg-black/25 ring-2 ring-white/60"
      role="application"
      aria-label="Walking stick: push it the way you want to walk. On a computer, use the arrow keys or W A S D."
      onPointerDown={(e) => {
        e.stopPropagation();
        active.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        place(e);
      }}
      onPointerMove={(e) => active.current === e.pointerId && place(e)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span
        aria-hidden
        className="size-14 rounded-full bg-white/90 shadow-lg"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
