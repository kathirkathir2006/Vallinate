import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Auth + realtime dashboard: prefer request-time rendering over Cache Components.
  cacheComponents: false,
  serverExternalPackages: ["mammoth", "xlsx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
