// Sentry bootstrap for the Node.js runtime, registered by
// src/instrumentation.ts. Uses the server-only SENTRY_DSN — never the
// NEXT_PUBLIC_ variant (which is for the browser SDK only).
import * as Sentry from "@sentry/nextjs";

import { env } from "@/lib/env";

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    // 10% trace sampling on client and server (owner decision, Phase 11c).
    tracesSampleRate: 0.1,
  });
}
