// Turns a phone's jumpy GPS readings into a steady position.
//
// A phone standing still still reports spots that wander 5 to 30 metres. Each reading also
// says how unsure it is. So we keep a running best guess: sure readings pull it a lot,
// unsure ones barely move it (this is a simple "Kalman filter"). On top of that, the dot
// stays put until you have clearly moved.
import { metresBetween, type LngLat } from "@/lib/geo";

// time in milliseconds; speed in metres per second, when the phone knows it
export type Reading = { at: LngLat; accuracy: number; time: number; speed?: number | null };
export type Steady = { at: LngLat; accuracy: number };

// How much you may have moved each second. Phones measure speed separately from position,
// and more reliably, so it tells us whether to hold the dot still or let it run.
function restlessness(speed: number | null | undefined): number {
  if (speed === null || speed === undefined || Number.isNaN(speed)) return 1.5;
  return speed < 0.4 ? 0.3 : 5;
}
const TOO_FAST_M_PER_S = 9; // nobody walks this fast: probably a bad reading
const JUMPS_TO_BELIEVE = 3; // ...unless it keeps happening (a keke, or a first guess that was wrong)

export function createSteady() {
  let guess: LngLat | null = null;
  let doubt = 0; // how unsure the guess is, in metres squared
  let time = 0;
  let shown: Steady | null = null;
  let jumps = 0;

  function restart(r: Reading): Steady {
    guess = r.at;
    doubt = r.accuracy ** 2;
    time = r.time;
    jumps = 0;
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

    const gap = metresBetween(guess, r.at);
    const possible = TOO_FAST_M_PER_S * Math.max(seconds, 1) + before + accuracy;
    if (gap > possible) {
      jumps += 1;
      return jumps >= JUMPS_TO_BELIEVE ? restart({ ...r, accuracy }) : shown;
    }
    jumps = 0;

    doubt += seconds * restlessness(r.speed) ** 2;
    const trust = doubt / (doubt + accuracy ** 2); // 0 = ignore the reading, 1 = believe it fully
    guess = [guess[0] + (r.at[0] - guess[0]) * trust, guess[1] + (r.at[1] - guess[1]) * trust];
    doubt *= 1 - trust;
    time = r.time;

    const moved = metresBetween(shown.at, guess);
    const now = Math.max(Math.sqrt(doubt), accuracy * 0.6); // stay honest about the circle of doubt
    const clearlyMoved = moved > Math.max(3, Math.min(8, accuracy * 0.3));
    if (clearlyMoved) shown = { at: guess, accuracy: now };
    else if (Math.abs(now - shown.accuracy) > 5) shown = { at: shown.at, accuracy: now };
    return shown;
  };
}
