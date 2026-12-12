import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hackathon: every page is dynamic (classic model), no Cache Components.
  cacheComponents: false,
  // Dev only: lets a phone on the same Wi-Fi or hotspot open `next dev` by the Mac's IP.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.20.10.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "zvmsabqgkzmfqqpdshqw.supabase.co" }],
  },
  experimental: {
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
