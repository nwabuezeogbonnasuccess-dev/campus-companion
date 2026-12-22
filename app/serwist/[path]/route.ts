// Builds the service worker (app/sw.ts) and serves it at /serwist/sw.js.
import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";
import { offlinePages } from "@/lib/offline-pages";

// A version label so phones know when saved pages have changed and must be refreshed.
// On Vercel it's the commit being deployed; on this computer, the latest Git commit.
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ||
  crypto.randomUUID();

const serwist = createSerwistRoute({
  additionalPrecacheEntries: offlinePages.map((url) => ({ url, revision })),
  swSrc: "app/sw.ts",
  // The ground pictures (about 8 MB) are not saved when the app installs; each one is saved
  // the first time it is seen instead (see app/sw.ts), so installing stays light.
  globIgnores: ["**/node_modules/**/*", "public/ground/**/*", "public/ground-wet/**/*", "public/basemap/**/*"], // the base map is saved by lib/offline-map.ts
  useNativeEsbuild: true,
});

export const generateStaticParams = serwist.generateStaticParams;

// This project uses Cache Components: a route is built ahead of time only when its
// work is marked as cacheable. Building the worker inside a "use cache" helper means
// it is bundled once at build time instead of on every request.
async function buildFile(path: string) {
  "use cache";
  const res = await serwist.GET(new Request("http://localhost/"), { params: Promise.resolve({ path }) });
  return {
    status: res.status,
    body: await res.text(),
    contentType: res.headers.get("content-type") ?? "application/javascript",
    swAllowed: res.headers.get("service-worker-allowed"),
  };
}

export async function GET(_request: Request, ctx: RouteContext<"/serwist/[path]">) {
  const { path } = await ctx.params;
  const file = await buildFile(path);
  const headers = new Headers({ "content-type": file.contentType });
  if (file.swAllowed) headers.set("service-worker-allowed", file.swAllowed);
  return new Response(file.body, { status: file.status, headers });
}
