// Next.js instrumentation hook — runs once per runtime when the server
// starts. Registers the Sentry SDK on the Node.js and Edge runtimes; the
// browser SDK is initialised separately by src/instrumentation-client.ts
// (SDK v11 convention).
//
// process.env.NEXT_RUNTIME is injected by Next.js itself at runtime and is
// part of the official Sentry/Next.js integration pattern (Sentry Next.js
// manual-setup docs, checked 2026-12-18) — it is not an application
// environment variable, which is why it is the one direct process.env read
// outside src/lib/env.ts.
import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Captures uncaught errors from Server Components, the edge proxy and route
// handlers (SDK hook; requires Next 15+ and @sentry/nextjs 8.28+).
export const onRequestError = Sentry.captureRequestError;
