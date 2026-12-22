"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { Flag, LocateFixed, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/map/bits";
import { turnIcons } from "@/components/map/RoutePanel";
import { formatDistance, formatMinutes, metresBetween, turnAngle, type LngLat } from "@/lib/geo";
import { gps } from "@/lib/location";
import { pointAlong, progressOn, type Route } from "@/lib/routing";
import { metresPerSecond, settings } from "@/lib/settings";

const SAY_NOW_M = 25; // speak the turn when it is this close
const ARRIVED_M = 15;
const OFF_ROUTE_M = 30; // further than this from the line, three times in a row = wrong way
const PREVIEW_TICK_MS = 50;

// The clearest English voice the phone has: Nigerian English first, then British, then any.
function englishVoice(): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices();
  for (const lang of ["en-NG", "en-GB", "en-US"]) {
    const v = all.find((x) => x.lang.replace("_", "-") === lang);
    if (v) return v;
  }
  return all.find((x) => x.lang.startsWith("en")) ?? null;
}

// Say a direction. Each one waits for the one before to finish instead of cutting it off
// mid-word; only "urgent" ones (arrived, finding a new way) replace what is being said.
function speak(text: string, urgent = false) {
  if (!settings.get().voice || !("speechSynthesis" in window)) return;
  const talk = window.speechSynthesis;
  if (urgent) talk.cancel();
  const words = new SpeechSynthesisUtterance(text);
  const voice = englishVoice();
  if (voice) words.voice = voice;
  words.lang = voice?.lang ?? "en-GB";
  words.rate = 0.95;
  talk.speak(words);
}
const talking = () => "speechSynthesis" in window && settings.get().voice && window.speechSynthesis.speaking;

// Live walking directions: follows you (or a pretend walker, in preview),
// says each turn, and asks for a new route when you leave the line.
export function Walk({
  map,
  makeMarker,
  route,
  destination,
  preview,
  onReroute,
  onEnd,
}: {
  map: MapLibreMap;
  makeMarker: () => Marker; // the dot for the pretend walker
  route: Route;
  destination: string;
  preview: boolean;
  onReroute: (from: LngLat) => void;
  onEnd: () => void;
}) {
  const { voice, awake, pace } = settings.use();
  const [now, setNow] = useState<{ at: number; accuracy: number } | null>(null);
  const [arrived, setArrived] = useState(false);
  const [following, setFollowing] = useState(true);
  const said = useRef(new Set<string>());
  const strayed = useRef(0);
  const facing = useRef<number | null>(null);

  const total = route.metres;
  const nextAfter = (at: number) => {
    const i = route.steps.findIndex((s, k) => k > 0 && s.at > at + 2);
    return i === -1 ? route.steps.length - 1 : i;
  };

  function sayOnce(key: string, text: string) {
    if (said.current.has(key)) return;
    said.current.add(key);
    speak(text);
  }

  // Everything that happens each time the walker moves.
  const moved = useEffectEvent((p: LngLat, accuracy: number) => {
    if (arrived) return;
    const here = progressOn(route, p);
    setNow({ at: here.at, accuracy });

    const end = route.steps[route.steps.length - 1].point;
    if (preview ? total - here.at < 1 : metresBetween(p, end) < ARRIVED_M) {
      setArrived(true);
      if (following) map.easeTo({ center: p, duration: preview ? 0 : 900 });
      speak(`You have arrived at ${destination}`, true);
      return;
    }

    // A poor GPS signal must not trigger a new route, so allow for its error.
    strayed.current = here.off > Math.max(OFF_ROUTE_M, accuracy * 1.3) ? strayed.current + 1 : 0;
    if (!preview && strayed.current >= 3) {
      strayed.current = 0;
      speak("Finding a new way", true);
      onReroute(p);
      return;
    }

    const i = nextAfter(here.at);
    const step = route.steps[i];
    const left = step.at - here.at;
    if (!said.current.size) sayOnce("start", route.steps[0].text);
    else if (step.turn !== "arrive") {
      if (left <= SAY_NOW_M) sayOnce(`now ${i}`, step.text);
      else if (!preview && left > 60 && i > 1) sayOnce(`soon ${i}`, `In ${Math.round(left / 10) * 10} metres, ${step.text}`);
    }

    if (following) {
      // Turn the map gently towards the way ahead.
      const from = facing.current ?? here.heading;
      const bearing = from + turnAngle(from, here.heading) * (preview ? 0.08 : 1);
      facing.current = bearing;
      map.easeTo({
        center: p,
        bearing,
        zoom: 18,
        pitch: 60,
        offset: [0, map.getContainer().clientHeight * 0.14], // keep the dot low, so more of the way ahead shows
        duration: preview ? 0 : 900,
      });
    }
  });

  // Where the positions come from: the phone's GPS, or a pretend walk along the line.
  useEffect(() => {
    if (!preview) {
      const read = () => {
        const { fix } = gps.get();
        if (fix) moved(fix.at, fix.accuracy);
      };
      const first = setTimeout(read);
      const stop = gps.subscribe(read);
      return () => {
        clearTimeout(first);
        stop();
      };
    }
    const marker = makeMarker().setLngLat(pointAlong(route, 0)).addTo(map);
    const metresPerTick = Math.max(0.4, Math.min(1.5, total / 500)); // long walks play faster
    let metres = 0;
    const timer = setInterval(() => {
      if (talking()) return; // the pretend walker waits while a direction is being said
      metres = Math.min(total, metres + metresPerTick);
      const p = pointAlong(route, metres);
      marker.setLngLat(p);
      moved(p, 0);
      if (metres >= total) clearInterval(timer);
    }, PREVIEW_TICK_MS);
    return () => {
      clearInterval(timer);
      marker.remove();
    };
  }, [preview, route, total, map, makeMarker]);

  // Dragging the map pauses following, so you can look around.
  useEffect(() => {
    const pause = () => setFollowing(false);
    map.on("dragstart", pause);
    return () => {
      map.off("dragstart", pause);
      window.speechSynthesis?.cancel();
    };
  }, [map]);

  // Keep the screen on. Phones drop this when you leave the app, so ask again on return.
  useEffect(() => {
    if (!awake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let ended = false;
    async function ask() {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (ended) lock.release();
      } catch {
        // Battery saver can refuse: directions still work.
      }
    }
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", ask);
      lock?.release();
    };
  }, [awake]);

  const at = now?.at ?? 0;
  const step = route.steps[nextAfter(at)];
  const Icon = arrived ? Flag : turnIcons[step.turn];
  const left = Math.max(0, total - at);

  return (
    <>
      <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex items-center gap-4 rounded-3xl bg-surface px-5 py-4 shadow-2xl ring-1 ring-line lg:right-auto lg:left-4 lg:w-96">
        <Icon aria-hidden size={36} strokeWidth={2.5} className="shrink-0 text-sunrise-ink" />
        <div className="min-w-0 flex-1">
          {arrived ? (
            <p className="font-display text-xl leading-tight font-bold">You&apos;ve arrived at {destination}</p>
          ) : now ? (
            <>
              <p className="font-display text-2xl leading-none font-bold">{formatDistance(step.at - at)}</p>
              <p aria-live="polite" className="mt-1.5 leading-snug">
                {step.text}
              </p>
            </>
          ) : (
            <p className="font-display text-xl font-bold">Finding you…</p>
          )}
          {!arrived && now && now.accuracy > 35 ? (
            <p className="mt-1 text-sm text-muted">
              Weak GPS: you could be {Math.round(now.accuracy)} m from the dot.
            </p>
          ) : null}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 rounded-t-3xl bg-page px-5 py-4 shadow-2xl ring-1 ring-line lg:right-auto lg:bottom-4 lg:left-4 lg:w-96 lg:rounded-3xl">
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold">
            {arrived ? "All done" : formatMinutes(left / metresPerSecond[pace])}
          </p>
          <p className="truncate text-sm text-muted">
            {arrived ? destination : `${preview ? "Preview, " : "Draft route, "}${formatDistance(left)} left`}
          </p>
        </div>
        {!following && !arrived ? (
          <Button
            aria-label="Follow me again"
            className="px-3.5"
            onClick={() => {
              facing.current = null;
              setFollowing(true);
            }}
          >
            <LocateFixed aria-hidden size={20} />
          </Button>
        ) : null}
        <Button
          aria-label={voice ? "Turn voice off" : "Turn voice on"}
          className="px-3.5"
          onClick={() => {
            window.speechSynthesis?.cancel();
            settings.set((s) => ({ ...s, voice: !s.voice }));
          }}
        >
          {voice ? <Volume2 aria-hidden size={20} /> : <VolumeX aria-hidden size={20} />}
        </Button>
        <Button look="main" onClick={onEnd}>
          {arrived ? "Done" : "End"}
        </Button>
      </div>
    </>
  );
}
