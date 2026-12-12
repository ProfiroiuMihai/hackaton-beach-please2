import type { MetadataRoute } from "next";

// Lets phones install the festival app from the browser ("Add to Home Screen" /
// "Install app"): it then opens full screen from its own icon, like a store app.
// Only /app is the installed app; the dashboard stays a normal web page.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Beach, Please! · Quests",
    short_name: "BP Quests",
    description: "Misiuni, puncte și filme personale la festival.",
    lang: "ro",
    start_url: "/app",
    scope: "/app",
    display: "standalone",
    orientation: "portrait",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
