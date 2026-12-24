import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Basic security headers for every page, plus "never cache the service worker itself"
  // so phones always pick up the newest version.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Asks Chrome-type browsers to say the phone model, so the founder's access log can tell
          // two phones apart (lib/lock.ts). iPhones never say it.
          { key: "Accept-CH", value: "Sec-CH-UA-Model" },
        ],
      },
      {
        source: "/serwist/:path*",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
};

// withSerwist lets the service-worker builder (esbuild) run on the server.
export default withSerwist(nextConfig);
