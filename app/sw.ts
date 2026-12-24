// The service worker: a small script the browser runs in the background.
// It saves the app's files on the phone so the app opens fast and keeps working offline.
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, NetworkOnly, Serwist } from "serwist";
import { MAP_CACHE, MAP_PATH } from "@/lib/offline-map";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Map pieces: use the copy saved by lib/offline-map.ts first, the internet second.
    // A "?fresh" request is that saver asking for the newest index, so it skips the copy.
    {
      matcher: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith(MAP_PATH) && url.searchParams.has("fresh"),
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith(MAP_PATH),
      handler: new CacheFirst({ cacheName: MAP_CACHE, matchOptions: { ignoreVary: true } }),
    },
    // Ground pictures: saved the first time they are seen, then shown from the phone.
    {
      matcher: ({ url }) => url.pathname.startsWith("/ground/") || url.pathname.startsWith("/ground-wet/"),
      handler: new CacheFirst({ cacheName: "ground" }),
    },
    ...defaultCache,
  ],
  // If a page was never saved and there is no internet, show the offline page instead of an error.
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();

// The founder's access alerts (lib/notify.ts): show the notification, and open /admin when tapped.
self.addEventListener("push", (event) => {
  const data = (event.data?.json() ?? {}) as { title?: string; body?: string; url?: string };
  event.waitUntil(
    self.registration.showNotification(data.title ?? "Access alert", {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: data.url ?? "/admin" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data as { url?: string } | undefined)?.url ?? "/admin";
  event.waitUntil(self.clients.openWindow(url));
});
