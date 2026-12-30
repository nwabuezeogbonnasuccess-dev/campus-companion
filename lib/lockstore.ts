// (lib/lockstore.ts: server-side records for the phone lock. Not the same as lib/store.ts, which is on the phone.)
// Where the phone lock keeps its records: a free Upstash Redis database, reached over HTTPS.
// Vercel's Upstash integration sets KV_REST_API_URL and KV_REST_API_TOKEN (older ones: UPSTASH_REDIS_REST_*).
// On this computer, with no database set, the records live in memory and vanish when the dev server stops.
const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const remote = !!(URL_ && TOKEN);

// In production without a database, the lock can't work, so nobody gets in (see lib/lock.ts).
export const storeReady = remote || process.env.NODE_ENV !== "production";

type Arg = string | number;

export async function run(commands: Arg[][]): Promise<unknown[]> {
  if (!remote) return commands.map(memory);
  const response = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Store answered ${response.status}`);
  const results = (await response.json()) as { result?: unknown; error?: string }[];
  return results.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

// A tiny stand-in for the few Redis commands the lock and the map reports use, for testing on this computer.
const mem = ((globalThis as { __ccStore?: Map<string, unknown> }).__ccStore ??= new Map());

function memory([command, key, ...rest]: Arg[]): unknown {
  const k = String(key);
  switch (String(command).toUpperCase()) {
    case "HGETALL": {
      const h = (mem.get(k) as Record<string, string>) ?? {};
      return Object.entries(h).flat();
    }
    case "HSET": {
      const h = ((mem.get(k) as Record<string, string>) ?? {}) as Record<string, string>;
      for (let i = 0; i < rest.length; i += 2) h[String(rest[i])] = String(rest[i + 1]);
      mem.set(k, h);
      return rest.length / 2;
    }
    case "HGET": {
      const h = (mem.get(k) as Record<string, string>) ?? {};
      return h[String(rest[0])] ?? null;
    }
    case "HDEL": {
      const h = (mem.get(k) as Record<string, string>) ?? {};
      for (const field of rest) delete h[String(field)];
      return rest.length;
    }
    case "LPUSH": {
      const list = ((mem.get(k) as string[]) ?? []) as string[];
      list.unshift(...rest.map(String).reverse());
      mem.set(k, list);
      return list.length;
    }
    case "LTRIM": {
      const list = (mem.get(k) as string[]) ?? [];
      mem.set(k, list.slice(Number(rest[0]), Number(rest[1]) + 1));
      return "OK";
    }
    case "LRANGE": {
      const list = (mem.get(k) as string[]) ?? [];
      const end = Number(rest[1]);
      return list.slice(Number(rest[0]), end < 0 ? undefined : end + 1);
    }
    case "DEL":
      return mem.delete(k) ? 1 : 0;
    case "EXPIRE": {
      // Good enough for testing: forget the record after that many seconds.
      if (!mem.has(k)) return 0;
      setTimeout(() => mem.delete(k), Number(rest[0]) * 1000).unref?.();
      return 1;
    }
    default:
      throw new Error(`Not supported here: ${command}`);
  }
}

// Redis returns a hash as [field, value, field, value, …]; this turns it into an object.
export const asRecord = (flat: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  const list = Array.isArray(flat) ? flat : [];
  for (let i = 0; i < list.length; i += 2) out[String(list[i])] = String(list[i + 1]);
  return out;
};
