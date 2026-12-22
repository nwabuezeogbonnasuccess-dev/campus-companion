// Who may open the app while it is private. Each person gets their own code, so one code can be
// switched off without locking anyone else out. The list lives in the ACCESS_HASHES setting on Vercel
// (and .env.local on this computer), never in the code: "who:fingerprint,who:fingerprint".
// Only fingerprints (SHA-256) are stored; the codes themselves are in a private file outside the app.
// If the setting is missing, nobody gets in.
const ACCESS = (process.env.ACCESS_HASHES ?? "")
  .split(",")
  .map((entry) => entry.trim().split(":"))
  .filter(([who, hash]) => who && hash?.length === 64)
  .map(([who, hash]) => ({ who, hash }));

export const ACCESS_COOKIE = "cc_access";

// Turns a typed code into its fingerprint. Spaces, dashes and small letters don't matter.
export async function fingerprint(code: string): Promise<string> {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("cc-access:" + clean));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const allowed = (hash: string | undefined) => !!hash && ACCESS.some((person) => person.hash === hash);
