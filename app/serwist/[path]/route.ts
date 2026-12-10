// Builds the service worker (app/sw.ts) and serves it at /serwist/sw.js.
import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";

// A version label so phones know when the saved offline page has changed.
const revision =
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() || crypto.randomUUID();

const route = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/~offline", revision }],
  swSrc: "app/sw.ts",
  useNativeEsbuild: true,
});

// Only these two exports: this project uses Cache Components, which does not allow
// the older `dynamic` and `revalidate` settings Serwist also offers.
export const { generateStaticParams, GET } = route;
