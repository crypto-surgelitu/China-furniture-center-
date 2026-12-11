import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Keep AGENTS.md owner-edited; Next must not append agent rules to it.
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: false,
  },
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
