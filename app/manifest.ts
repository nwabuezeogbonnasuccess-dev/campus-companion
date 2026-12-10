import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";

// The "web app manifest": tells phones the app's name, icon and colours,
// so it can be installed on the home screen and open full-screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.name,
    short_name: brand.shortName,
    description: brand.description,
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: brand.colors.page,
    theme_color: brand.colors.page,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
