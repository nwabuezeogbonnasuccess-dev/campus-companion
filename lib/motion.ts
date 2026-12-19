// Is the person walking or standing still? The phone's movement sensor knows better than GPS:
// walking shakes a phone with every step. Nothing from the sensor is saved or sent anywhere.

const STEPS = 0.9; // shaking, in metres per second squared, that means walking
const CALM = 0.5; // less than this means standing (a hand holding a phone trembles a little)
const CALM_MS = 2000; // ...for this long, so one slow step doesn't count as stopping

export function createMotion() {
  let average = 0;
  let spread = 0;
  let count = 0;
  let calmSince: number | null = null;
  let moving: boolean | null = null; // null: no sensor, or too early to tell

  return {
    moving: () => moving,
    // pull: total acceleration including gravity; time in milliseconds
    read(pull: number, time: number) {
      if (count === 0) average = pull;
      count += 1;
      const off = pull - average;
      average += off * 0.05;
      spread += (off * off - spread) * 0.05;
      if (count < 30) return;
      const shake = Math.sqrt(spread);
      if (shake > STEPS) {
        moving = true;
        calmSince = null;
      } else if (shake < CALM) {
        calmSince ??= time;
        if (time - calmSince >= CALM_MS) moving = false;
      } else calmSince = null;
    },
  };
}
