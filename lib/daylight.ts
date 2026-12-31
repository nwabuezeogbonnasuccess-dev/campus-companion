// The real sun over Agbani, and the season, from the phone's clock.
// The map and the walking view use it so light, shadows and grass match what students see outside.

const AGBANI = { lat: 6.305, lng: 7.539 };
const RAD = Math.PI / 180;

// Rainy season, roughly April to October: the grass is green. The rest of the year it is dry and brown.
export type Season = "wet" | "dry";
export function seasonOf(date = new Date()): Season {
  const month = new Date(date.getTime() + 3600_000).getUTCMonth(); // Nigerian time is UTC+1
  return month >= 3 && month <= 9 ? "wet" : "dry";
}

// Where the ground pictures for a season are kept (the painter is scripts/nature/ground.py).
export function groundFolder(season: Season = seasonOf()): string {
  return season === "wet" ? "/ground-wet" : "/ground";
}

// Height of the sun above the horizon and its compass direction, both in radians.
// A short version of the usual astronomy formulas: good to about a degree, plenty for shadows.
export function sunPosition(date = new Date()): { height: number; bearing: number } {
  const days = date.getTime() / 86_400_000 - 10_957.5; // days since noon, 1 January 2000
  const anomaly = (357.529 + 0.98560028 * days) * RAD;
  const meanLongitude = 280.459 + 0.98564736 * days;
  const longitude = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = (23.439 - 0.00000036 * days) * RAD;
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const siderealHours = (18.697374558 + 24.06570982441908 * days) % 24;
  const hourAngle = (siderealHours * 15 + AGBANI.lng) * RAD - rightAscension;
  const lat = AGBANI.lat * RAD;
  const height = Math.asin(Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle));
  const bearing = Math.atan2(-Math.sin(hourAngle), Math.tan(declination) * Math.cos(lat) - Math.sin(lat) * Math.cos(hourAngle));
  return { height, bearing };
}

export type Daylight = {
  toSun: [east: number, up: number, south: number]; // unit vector pointing at the sun, for shadows
  shadows: boolean; // false once the sun is too low to cast clear shadows
  sun: { colour: string; strength: number };
  sky: { colour: string; ground: string; strength: number }; // soft light from the whole sky
  shade: number; // how much of the day's brightness the ground keeps, 0.45 at night to 1 by day
  skyColour: string; // the walking view's sky and haze
};

const mixColour = (a: string, b: string, t: number) => {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * Math.min(1, Math.max(0, t))));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const between = (x: number, lo: number, hi: number) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)));

// The light at a moment: white sun at midday, gold near sunrise and sunset, blue dusk, dim moonlit night.
// Night never goes fully dark: the map must stay easy to read.
export function daylightAt(date = new Date()): Daylight {
  const { height, bearing } = sunPosition(date);
  const deg = height / RAD;
  const day = between(deg, -6, 12); // 0 at night, 1 once the sun is well up
  const gold = between(deg, 22, 3) * between(deg, -2, 3); // strongest just after sunrise and before sunset
  // Shadows come from where the sun really is, but never flatter than 12 degrees: very long shadows smear.
  const castHeight = Math.max(height, 12 * RAD);
  const toSun: Daylight["toSun"] = [
    Math.cos(castHeight) * Math.sin(bearing),
    Math.sin(castHeight),
    -Math.cos(castHeight) * Math.cos(bearing),
  ];
  const wet = seasonOf(date) === "wet";
  const daySky = wet ? "#b9cde0" : "#d3d9dc"; // clearer blue in the rains, pale harmattan haze in the dry season
  const skyColour = mixColour(mixColour("#1c2438", "#6d7a99", between(deg, -12, -2)), mixColour(daySky, "#e8c49a", gold), between(deg, -2, 6));
  return {
    toSun,
    shadows: deg > 2,
    sun: { colour: mixColour("#fff0dc", "#ff9d4d", gold), strength: 2.4 * between(deg, 0, 15) * (1 + 0.25 * gold) },
    sky: {
      colour: mixColour("#7f92c4", mixColour("#fff6ea", "#ffc58c", gold), day),
      ground: mixColour("#2f3550", "#c98a63", day),
      strength: 0.9 + 1.0 * day,
    },
    shade: 0.45 + 0.55 * day,
    skyColour,
  };
}

// Today's sunrise and sunset over Agbani, from the same sun as the map (good to a minute or two).
// Found by stepping through the day until the sun's top edge crosses the horizon.
export function sunTimes(date = new Date()): { rise: Date; set: Date } {
  const WAT = 3600_000; // Nigerian time is UTC+1, all year
  const local = new Date(date.getTime() + WAT);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - WAT;
  const up = (t: number) => sunPosition(new Date(t)).height > -0.833 * RAD; // the sun's edge, with the air's bending
  let rise = midnight + 6 * 3600_000;
  let set = midnight + 18 * 3600_000;
  for (let t = midnight; t < midnight + 86_400_000; t += 60_000) {
    if (!up(t) && up(t + 60_000) && t < midnight + 12 * 3600_000) rise = t + 60_000;
    if (up(t) && !up(t + 60_000) && t > midnight + 12 * 3600_000) set = t + 60_000;
  }
  return { rise: new Date(rise), set: new Date(set) };
}

// "6:42 pm", in Nigerian time whatever the phone's own time zone.
export const clockTime = (d: Date) =>
  d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
