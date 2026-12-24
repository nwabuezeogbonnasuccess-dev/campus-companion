// The pass a phone keeps after a right code: "who.phone.signature". The signature proves the app made it,
// so nobody can write their own pass or copy someone's name into it. ACCESS_SECRET (on Vercel and in
// .env.local) signs it; if it's missing in production, no pass is valid and nobody gets in.
const SECRET =
  process.env.ACCESS_SECRET ?? (process.env.NODE_ENV === "production" ? "" : "local-testing-only-secret");

export const PASS_COOKIE = "cc_pass";

async function sign(text: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text)));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// A short marker for an internet connection: the same connection always gives the same marker,
// but the marker can't be turned back into the address, and it says nothing about location.
export async function scramble(text: string): Promise<string> {
  return (await sign(`net:${text}`)).slice(0, 6);
}

const NAME = /^[a-z0-9_-]{1,32}$/i;
const PHONE = /^[a-f0-9]{32}$/;

export const newPhoneId = () => crypto.randomUUID().replace(/-/g, "");

export async function makePass(who: string, phone: string): Promise<string> {
  return `${who}.${phone}.${await sign(`${who}.${phone}`)}`;
}

export async function readPass(value: string | undefined): Promise<{ who: string; phone: string } | null> {
  if (!SECRET || !value) return null;
  const [who, phone, signature, ...extra] = value.split(".");
  if (extra.length || !NAME.test(who ?? "") || !PHONE.test(phone ?? "") || !signature) return null;
  const expected = await sign(`${who}.${phone}`);
  if (expected.length !== signature.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0 ? { who, phone } : null;
}
