import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Client-side demo (all data via the client service layer), so Cache Components /
  // partial prefetching are off: they keep stale client state alive across navigations.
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
