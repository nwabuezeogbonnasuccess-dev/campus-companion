// Turns a phone's jumpy GPS readings into a steady position.
//
// A phone standing still still reports spots that wander 5 to 30 metres. Each reading also
// says how unsure it is. So we keep a running best guess: sure readings pull it a lot,
// unsure ones barely move it (this is a simple "Kalman filter"). On top of that, the dot
// stays locked in place while you stand still.
import { metresBetween, type LngLat } from "@/lib/geo";

export type Reading = {
  at: LngLat;
  accuracy: number;
  time: number; // milliseconds
  speed?: number | null; // metres per second, when the phone knows it
  moving?: boolean | null; // from the movement sensor, when there is one
};
export type Steady = { at: LngLat; accuracy: number };

// The movement sensor and the phone's own speed are both better than position at telling
// standing from walking. Someone riding sits still, so a real speed beats a calm sensor.
function pace({ speed, moving }: Reading): "still" | "going" | "unknown" {
  const known = typeof speed === "number" && !Number.isNaN(speed);
  if (known && speed > 1.5) return "going";
  if (moving === false) return "still";
  if (moving) return "going";
  if (known) return speed < 0.4 ? "still" : "going";
  return "unknown";
}
const METRES_A_SECOND = { still: 0.1, going: 4, unknown: 1 }; // how far you may have moved
const TOO_FAST_M_PER_S = 9; // nobody walks this fast: probably a bad reading
const FAR_TO_BELIEVE = 10; // readings in a row that say a locked dot is in the wrong place
const JUMPS_TO_BELIEVE = 3; // ...unless it keeps happening (a keke, or a first guess that was wrong)

export function createSteady() {
  let guess: LngLat | null = null;
  let doubt = 0; // how unsure the guess is, in metres squared
  let time = 0;
  let shown: Steady | null = null;
  let jumps = 0;
  let far = 0;

  function restart(r: Reading): Steady {
    guess = r.at;
    doubt = r.accuracy ** 2;
    time = r.time;
    jumps = 0;
    far = 0;
    shown = { at: r.at, accuracy: r.accuracy };
    return shown;
  }

  // Returns the position to show. It is the same object as last time when nothing really changed.
  return function steady(r: Reading): Steady {
    const accuracy = Math.max(r.accuracy, 3); // no phone is better than this
    if (!guess || !shown) return restart({ ...r, accuracy });

    const seconds = Math.max(0, (r.time - time) / 1000);
    if (seconds > 60) return restart({ ...r, accuracy }); // the phone was asleep: start again

    // A much better reading than we had (the first one is often a rough guess from phone masts).
    const before = Math.sqrt(doubt);
    if (accuracy * 3 < before) return restart({ ...r, accuracy });

    const now = pace(r);
    const gap = metresBetween(guess, r.at);
    if (now === "still") {
      // Standing still, so a far-off reading is a bad one. If they keep coming, the lock is in
      // the wrong place: loosen it and drift over, as any single reading could be bad.
      if (gap > accuracy * 1.5 + before + 5) {
        far += 1;
        if (far < FAR_TO_BELIEVE) return shown;
        doubt = accuracy ** 2;
      }
      far = 0;
      jumps = 0;
    } else {
      const possible = TOO_FAST_M_PER_S * Math.max(seconds, 1) + before + accuracy;
      if (gap > possible) {
        jumps += 1;
        return jumps >= JUMPS_TO_BELIEVE ? restart({ ...r, accuracy }) : shown;
      }
      jumps = 0;
      far = 0;
    }

    doubt += seconds * METRES_A_SECOND[now] ** 2;
    const trust = doubt / (doubt + accuracy ** 2); // 0 = ignore the reading, 1 = believe it fully
    guess = [guess[0] + (r.at[0] - guess[0]) * trust, guess[1] + (r.at[1] - guess[1]) * trust];
    doubt *= 1 - trust;
    time = r.time;

    const moved = metresBetween(shown.at, guess);
    const circle = Math.max(Math.sqrt(doubt), accuracy * 0.6); // stay honest about the doubt
    const enough = {
      still: Math.max(10, accuracy * 0.8), // locked: only a big correction moves it
      going: Math.max(2, Math.min(6, accuracy * 0.25)),
      unknown: Math.max(6, accuracy * 0.7),
    }[now];
    if (moved > enough) shown = { at: guess, accuracy: circle };
    else if (Math.abs(circle - shown.accuracy) > 5) shown = { at: shown.at, accuracy: circle };
    return shown;
  };
}
