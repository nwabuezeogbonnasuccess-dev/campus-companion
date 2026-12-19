// Walking directions, worked out on the phone with no internet.
// The paths file (public/data/campus-paths.json) is a web of points joined by links.
// We find the shortest way through that web with Dijkstra's algorithm: always explore
// from the nearest point reached so far, until the destination is reached.
import { bearing, closestOnLine, metresBetween, turnAngle, type LngLat } from "@/lib/geo";

export type PathsFile = {
  kinds: string[];
  names: string[];
  points: LngLat[];
  links: [from: number, to: number, kind: number, name: number][];
};

type Link = { to: number; metres: number; kind: number; name: number };
export type Network = { file: PathsFile; from: Link[][] };

export type Turn = "start" | "straight" | "slight-left" | "left" | "sharp-left" | "slight-right" | "right" | "sharp-right" | "arrive";
export type Step = { turn: Turn; text: string; at: number; point: LngLat }; // at = metres from the start
export type Route = {
  line: LngLat[]; // the part on mapped roads and paths
  before: LngLat[]; // straight hop from you to the nearest path (nobody has mapped this bit)
  after: LngLat[]; // straight hop from the path to the destination
  metres: number; // everything, including both hops
  steps: Step[];
};

export function buildNetwork(file: PathsFile): Network {
  const from: Link[][] = file.points.map(() => []);
  for (const [a, b, kind, name] of file.links) {
    const metres = metresBetween(file.points[a], file.points[b]);
    from[a].push({ to: b, metres, kind, name });
    from[b].push({ to: a, metres, kind, name });
  }
  return { file, from };
}

let loading: Promise<Network> | null = null;
export function loadNetwork(): Promise<Network> {
  loading ??= fetch("/data/campus-paths.json")
    .then((res) => {
      if (!res.ok) throw new Error("paths file missing");
      return res.json();
    })
    .then((file: PathsFile) => buildNetwork(file))
    .catch((error) => {
      loading = null; // let the next try download it again
      throw error;
    });
  return loading;
}

type Snap = { a: number; b: number; kind: number; name: number; point: LngLat; metres: number };

// The nearest spot on any road or path.
function snap(net: Network, p: LngLat): Snap {
  let best: Snap | null = null;
  for (const [a, b, kind, name] of net.file.links) {
    const hit = closestOnLine(p, net.file.points[a], net.file.points[b]);
    if (!best || hit.metres < best.metres) best = { a, b, kind, name, point: hit.point, metres: hit.metres };
  }
  if (!best) throw new Error("no paths");
  return best;
}

// A queue that always hands back the smallest item first.
class NearestFirst {
  private items: [number, number][] = [];
  get size() {
    return this.items.length;
  }
  push(cost: number, id: number) {
    const h = this.items;
    h.push([cost, id]);
    let i = h.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (h[up][0] <= h[i][0]) break;
      [h[up], h[i]] = [h[i], h[up]];
      i = up;
    }
  }
  pop(): [number, number] {
    const h = this.items;
    const top = h[0];
    const last = h.pop()!;
    if (h.length) {
      h[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < h.length && h[l][0] < h[m][0]) m = l;
        if (r < h.length && h[r][0] < h[m][0]) m = r;
        if (m === i) break;
        [h[m], h[i]] = [h[i], h[m]];
        i = m;
      }
    }
    return top;
  }
}

type Piece = { kind: number; name: number };

export function findRoute(net: Network, start: LngLat, end: LngLat, destination: string): Route {
  const pts = net.file.points;
  const s = snap(net, start);
  const e = snap(net, end);

  let ids: number[] = [];
  const sameLink = s.a === e.a && s.b === e.b;
  if (!sameLink) {
    const cost = new Array<number>(pts.length).fill(Infinity);
    const came = new Array<number>(pts.length).fill(-1);
    const queue = new NearestFirst();
    for (const id of [s.a, s.b]) {
      cost[id] = metresBetween(s.point, pts[id]);
      queue.push(cost[id], id);
    }
    const tail = new Map([e.a, e.b].map((id) => [id, metresBetween(pts[id], e.point)]));
    let best = Infinity;
    let last = -1;
    while (queue.size) {
      const [c, id] = queue.pop();
      if (c >= best) break;
      if (c > cost[id]) continue;
      const t = tail.get(id);
      if (t !== undefined && c + t < best) {
        best = c + t;
        last = id;
      }
      for (const link of net.from[id]) {
        const next = c + link.metres;
        if (next < cost[link.to]) {
          cost[link.to] = next;
          came[link.to] = id;
          queue.push(next, link.to);
        }
      }
    }
    if (last === -1) throw new Error("no route");
    for (let id = last; id !== -1; id = came[id]) ids.push(id);
    ids = ids.reverse();
  }

  // The line to draw, and what kind of path each stretch of it is.
  const line: LngLat[] = [s.point];
  const pieces: Piece[] = [];
  const junction: boolean[] = [false]; // can you go more than one way here?
  const add = (point: LngLat, piece: Piece, isJunction: boolean) => {
    if (metresBetween(line[line.length - 1], point) < 0.05) {
      junction[junction.length - 1] ||= isJunction;
      return;
    }
    line.push(point);
    pieces.push(piece);
    junction.push(isJunction);
  };
  ids.forEach((id, i) => {
    const piece = i === 0 ? s : net.from[ids[i - 1]].find((l) => l.to === id)!;
    add(pts[id], piece, net.from[id].length > 2);
  });
  add(e.point, e, false);

  const lead = metresBetween(start, s.point);
  const trail = metresBetween(e.point, end);
  const steps = describe(net, line, pieces, junction, lead, trail, end, destination);
  return {
    line,
    before: lead > 2 ? [start, s.point] : [],
    after: trail > 2 ? [e.point, end] : [],
    metres: steps[steps.length - 1].at,
    steps,
  };
}

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
export const compassWord = (deg: number) => COMPASS[Math.round(deg / 45) % 8];

function turnFor(angle: number): Turn {
  const size = Math.abs(angle);
  if (size < 28) return "straight";
  const side = angle < 0 ? "left" : "right";
  if (size < 55) return `slight-${side}`;
  if (size > 130) return `sharp-${side}`;
  return side;
}

const TURN_WORDS: Record<Turn, string> = {
  start: "Head",
  straight: "Keep straight",
  "slight-left": "Bear left",
  left: "Turn left",
  "sharp-left": "Turn sharp left",
  "slight-right": "Bear right",
  right: "Turn right",
  "sharp-right": "Turn sharp right",
  arrive: "Arrive",
};

function describe(
  net: Network,
  line: LngLat[],
  pieces: Piece[],
  junction: boolean[],
  lead: number,
  trail: number,
  end: LngLat,
  destination: string,
): Step[] {
  const called = (p: Piece) => (p.name >= 0 ? net.file.names[p.name] : `the ${net.file.kinds[p.kind]}`);

  const along = [lead];
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + metresBetween(line[i - 1], line[i]));
  const total = along[along.length - 1] + trail;

  // The direction just before or after a point, measured over about 12 m
  // so that a tiny wiggle in the drawing is not mistaken for a turn.
  const look = (i: number, way: 1 | -1) => {
    let j = i + way;
    while (line[j + way] && Math.abs(along[j] - along[i]) < 12) j += way;
    return way === 1 ? bearing(line[i], line[j]) : bearing(line[j], line[i]);
  };

  const steps: Step[] = [];
  if (line.length > 1) {
    steps.push({
      turn: "start",
      text: `Head ${compassWord(look(0, 1))} on ${called(pieces[0])}`,
      at: 0,
      point: line[0],
    });
    for (let i = 1; i < line.length - 1; i++) {
      if (!junction[i]) continue; // the path simply bends: nothing to decide
      const turn = turnFor(turnAngle(look(i, -1), look(i, 1)));
      const before = called(pieces[i - 1]);
      const after = called(pieces[i]);
      if (turn === "straight" && before === after) continue;
      const previous = steps[steps.length - 1];
      if (turn === "straight" && along[i] - previous.at < 25) continue; // too soon to matter
      const named = pieces[i].name >= 0;
      const tail = before !== after ? ` onto ${after}` : named ? ` to stay on ${after}` : "";
      steps.push({ turn, text: TURN_WORDS[turn] + tail, at: along[i], point: line[i] });
    }
  } else {
    steps.push({ turn: "start", text: `Head ${compassWord(bearing(line[0], end))}`, at: 0, point: line[0] });
  }
  steps.push({ turn: "arrive", text: `Arrive at ${destination}`, at: total, point: end });
  return steps;
}

// Where you are along a route: the closest spot on it, and how far from it you are.
export function progressOn(route: Route, p: LngLat): { at: number; off: number; heading: number; point: LngLat } {
  const all = wholeLine(route);
  let walked = 0;
  let best = { at: 0, off: Infinity, heading: 0, point: p };
  for (let i = 1; i < all.length; i++) {
    const hit = closestOnLine(p, all[i - 1], all[i]);
    const length = metresBetween(all[i - 1], all[i]);
    if (hit.metres < best.off) {
      best = { at: walked + length * hit.t, off: hit.metres, heading: bearing(all[i - 1], all[i]), point: hit.point };
    }
    walked += length;
  }
  return best;
}

export function wholeLine(route: Route): LngLat[] {
  return [...route.before.slice(0, 1), ...route.line, ...route.after.slice(1)];
}

// The point a given number of metres along the route (used by the preview walk).
export function pointAlong(route: Route, metres: number): LngLat {
  const all = wholeLine(route);
  let left = metres;
  for (let i = 1; i < all.length; i++) {
    const length = metresBetween(all[i - 1], all[i]);
    if (left <= length && length > 0) {
      const t = left / length;
      return [all[i - 1][0] + (all[i][0] - all[i - 1][0]) * t, all[i - 1][1] + (all[i][1] - all[i - 1][1]) * t];
    }
    left -= length;
  }
  return all[all.length - 1];
}
