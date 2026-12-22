import type { MetadataRoute } from "next";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";

/** Lets people install the app. Opening it from the icon starts at the welcome screens. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${APP_NAME}: Language Translation App`,
    short_name: APP_NAME,
    description: APP_DESCRIPTION,
    lang: "en",
    start_url: "/welcome",
    display: "standalone",
    background_color: "#17453b",
    theme_color: "#17453b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
