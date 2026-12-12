import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hackathon: every page is dynamic (classic model), no Cache Components.
  cacheComponents: false,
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
