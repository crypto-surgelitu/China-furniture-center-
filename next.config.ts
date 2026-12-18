import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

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
  // Phase 9.2: product uploads live in the Supabase public storage bucket —
  // next/image needs the host allowlisted so admin previews and the public
  // gallery can render them (narrowed to public bucket objects only).
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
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

export default withSentryConfig(nextConfig, {
  // Phase 11c: Sentry build-time integration. Source-map upload is
  // deliberately OFF — enabling it later is a CI-only step, because it needs
  // SENTRY_AUTH_TOKEN / SENTRY_ORG / SENTRY_PROJECT secrets that must never
  // exist in this repository. Wire `sourcemaps.upload: true` and those
  // environment variables in the CI pipeline, not here.
  sourcemaps: {
    upload: false,
    injectDebugIds: false,
  },
});
