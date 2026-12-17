import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Keep AGENTS.md owner-edited; Next must not append agent rules to it.
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Phase 6 (owner-approved security headers, AGENTS §13). X-Frame-Options is
  // SAMEORIGIN deliberately: it governs who may frame US and stays compatible
  // with the Contact page's OpenStreetMap embed (maps are loaded by us).
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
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
