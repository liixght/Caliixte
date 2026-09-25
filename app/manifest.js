import { APP_NAME, APP_TAGLINE, BRAND_COLOR_GOLD } from "@/config";

// Served at /manifest.webmanifest. Makes the app installable to the home screen,
// which is also the prerequisite for iOS push notifications later.
export default function manifest() {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_TAGLINE,
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: BRAND_COLOR_GOLD,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };
}
