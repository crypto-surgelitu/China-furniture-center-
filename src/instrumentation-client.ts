// Sentry browser bootstrap (Next.js 16 App Router, @sentry/nextjs v11).
// This file name is an SDK convention: the build plugin loads it into the
// client bundle automatically. Do not import it from application code.
//
// The DSN is read through src/lib/env.ts (AGENTS.md Section 7). When
// NEXT_PUBLIC_SENTRY_DSN is unset the SDK stays dormant, so a checkout
// without Sentry credentials still builds and runs (relaxed-boot policy in
// src/lib/env.ts).
import * as Sentry from "@sentry/nextjs";

import { env } from "@/lib/env";

if (env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: env.NEXT_PUBLIC_SENTRY_DSN,
    // 10% trace sampling on client and server (owner decision, Phase 11c).
    tracesSampleRate: 0.1,
  });
}

// Required by the SDK's App Router routing instrumentation: keeps the active
// span across client-side route transitions.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
