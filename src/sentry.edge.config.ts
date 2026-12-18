// Sentry bootstrap for the Edge runtime (src/proxy.ts and edge route
// handlers), registered by src/instrumentation.ts. Same server-only DSN as
// the Node.js runtime.
import * as Sentry from "@sentry/nextjs";

import { env } from "@/lib/env";

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    // 10% trace sampling on client and server (owner decision, Phase 11c).
    tracesSampleRate: 0.1,
  });
}
