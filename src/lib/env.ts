import { z } from 'zod';

// Environment contract (AGENTS.md Section 7: environment variables are read
// only through this module and validated with Zod at startup).
//
// Only variables the application reads today are required. Integrations that
// are scaffolded but not wired yet (R2, Brevo, the tracker session secret)
// stay optional so the app boots on a checkout without those
// credentials; each must be promoted to required in the change that starts
// depending on it. Turnstile is optional on purpose — see the note below.
//
// A value that is present but empty is treated as unset, which is how
// `.env.local` expresses "not configured yet".

// `.catch(undefined)` keeps a bad optional value from failing the whole
// parse: an optional integration that is misconfigured degrades to "unset"
// exactly like a missing one (see the relaxed-boot note below).
const optionalString = z
  .preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional()
  )
  .catch(undefined);

const optionalUrl = z
  .preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().url().optional()
  )
  .catch(undefined);

const optionalEmail = z
  .preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().email().optional()
  )
  .catch(undefined);

const envSchema = z.object({
  // Supabase: Postgres, Auth and Storage. The service role key is server-only
  // (AGENTS.md Section 8) and must never move into a NEXT_PUBLIC_ variable or
  // reach the client bundle; its authoritative reader is src/lib/env.server.ts.
  // The public URL and anon key resolve to "" when unset so a checkout without
  // Supabase credentials still builds (hasSupabaseEnv is false, and the
  // catalogue degrades to its static placeholders — docs/TASKS.md §7).
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url()
    .or(z.literal(''))
    .catch(''),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().catch(''),
  SUPABASE_SERVICE_ROLE_KEY: optionalString,

  // Public origin used for canonical URLs, sitemap entries and share links.
  NEXT_PUBLIC_SITE_URL: optionalUrl,

  // Public application origin used for auth email redirects (password reset
  // links). Falls back to NEXT_PUBLIC_SITE_URL when unset.
  NEXT_PUBLIC_APP_URL: optionalUrl,

  // Public WhatsApp number shown on the floating button and CTAs (digits
  // only, E.164). Falls back to the DESIGN.md §11 placeholder in
  // src/config/site.ts when empty, so it must stay a string.
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().catch(''),

  // Cloudflare Turnstile bot protection for the public forms (AGENTS.md
  // Section 8). The site key is public by design; the secret key is
  // server-only and is read exclusively by
  // src/server/security/turnstile-guard.ts.
  //
  // Both are optional so that development and CI run without a Cloudflare
  // account: when TURNSTILE_SECRET_KEY is unset the guard logs one warning and
  // skips verification instead of failing every submission. Setting the secret
  // makes verification mandatory, so only set it once the widget is rendered
  // on every protected form (Phase 5b) — otherwise every public form breaks.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
  TURNSTILE_SECRET_KEY: optionalString,

  // Cloudflare R2 (not wired: uploads currently go to Supabase Storage).
  R2_ACCOUNT_ID: optionalString,
  R2_ACCESS_KEY_ID: optionalString,
  R2_SECRET_ACCESS_KEY: optionalString,
  R2_BUCKET_PUBLIC: optionalString,
  R2_BUCKET_PRIVATE: optionalString,
  R2_PUBLIC_BASE_URL: optionalUrl,

  // Transactional email (not wired).
  BREVO_API_KEY: optionalString,
  EMAIL_FROM: optionalEmail,
  EMAIL_REPLY_TO: optionalEmail,

  // Purchase-tracker session signing (not wired).
  TRACKER_SESSION_SECRET: optionalString,
  CRON_SECRET: optionalString,

  // Observability — Sentry error monitoring (Phase 11c). SENTRY_DSN feeds the
  // Node.js/Edge SDKs (src/sentry.server.config.ts, src/sentry.edge.config.ts)
  // and stays server-only; NEXT_PUBLIC_SENTRY_DSN feeds the browser SDK
  // (src/instrumentation-client.ts) and is public by design. Both are
  // optional: when unset the SDKs stay dormant, so a checkout without Sentry
  // credentials still builds. Source-map upload is not wired (CI-only step;
  // SENTRY_AUTH_TOKEN / SENTRY_ORG / SENTRY_PROJECT must never be read here).
  SENTRY_DSN: optionalUrl,
  NEXT_PUBLIC_SENTRY_DSN: optionalUrl,
  STITCH_API_KEY: optionalString,

  // Upstash Redis rate limiting (Phase 4) — the shared, cross-instance
  // backstop for the public form actions (AGENTS.md Section 8). Both keys are
  // OPTIONAL so local development and CI run without an Upstash account: the
  // limiter in src/lib/rate-limit.ts fails OPEN when they are unset or when
  // Upstash is unreachable — it is defense-in-depth and must never hard-block
  // a submission or crash an action.
  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalString,

  // Phase 3d auth hardening. STAFF_LOGIN_PATH replaces /admin/login (the old
  // path now returns 404); it must be path-safe and must not live under
  // /admin (where it would collide with the admin gate). STAFF_GATE_PIN is
  // the pre-login PIN compared server-side by POST /api/staff-gate; unset
  // (or empty, or below 6 characters) means the gate fails closed with 503.
  // NOTE: the runtime readers use src/server/security/staff-gate.ts
  // (middleware cannot import this module); keep the rules in sync.
  STAFF_LOGIN_PATH: z
    .string()
    .regex(
      /^\/[a-z0-9-_]+(?:\/[a-z0-9-_]+)*$/,
      'STAFF_LOGIN_PATH must be a lowercase path starting with "/"'
    )
    .refine(
      (value) => value !== '/admin' && !value.startsWith('/admin/'),
      'STAFF_LOGIN_PATH must not live under /admin'
    )
    .default('/staff-access')
    .catch('/staff-access'),
  STAFF_GATE_PIN: z
    .preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? undefined : value,
      z.string().min(6, 'STAFF_GATE_PIN must be at least 6 characters').max(64).optional()
    )
    .catch(undefined),

  // Phase 12b admin PIN gate. Optional: when unset the gate is disabled
  // outside production (verifyPin succeeds and checkPinCookie reports
  // verified); in production an unset value fails closed, so the gate can
  // never disappear silently because a deployment forgot the variable.
  // Server-only — never prefix with NEXT_PUBLIC_ and never read it in a
  // client component. Readers: src/server/pin-actions.ts (verification +
  // cookie issue) and src/lib/pin-middleware.ts (cookie check).
  ADMIN_ACCESS_PIN: optionalString,
});

// Explicit `process.env.KEY` member reads (never the whole `process.env`
// object) so Next.js can inline the NEXT_PUBLIC_* values into the client
// bundle — this module is imported by client components through
// src/config/site.ts.
const parsedEnv = envSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
  R2_BUCKET_PUBLIC: process.env.R2_BUCKET_PUBLIC,
  R2_BUCKET_PRIVATE: process.env.R2_BUCKET_PRIVATE,
  R2_PUBLIC_BASE_URL: process.env.R2_PUBLIC_BASE_URL,
  BREVO_API_KEY: process.env.BREVO_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO,
  TRACKER_SESSION_SECRET: process.env.TRACKER_SESSION_SECRET,
  CRON_SECRET: process.env.CRON_SECRET,
  SENTRY_DSN: process.env.SENTRY_DSN,
  NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  STITCH_API_KEY: process.env.STITCH_API_KEY,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  STAFF_LOGIN_PATH: process.env.STAFF_LOGIN_PATH,
  STAFF_GATE_PIN: process.env.STAFF_GATE_PIN,
  ADMIN_ACCESS_PIN: process.env.ADMIN_ACCESS_PIN,
});

if (!parsedEnv.success) {
  const keys = [
    ...new Set(parsedEnv.error.issues.map((issue) => issue.path.join('.'))),
  ]
    .filter(Boolean)
    .join(', ');

  const detail = `Invalid environment configuration (${keys}). Copy .env.example to .env.local and fill in the values.`;

  // Fail fast where a bad configuration would otherwise ship silently.
  if (process.env.NODE_ENV === 'production') {
    throw new Error(detail);
  }

  // In development, warn and carry on with whatever is set. This module is
  // imported by the public form actions (through the Turnstile guard), so a
  // throw here would take all three forms — the only conversion path — down at
  // import time. Code that genuinely needs a value (the Supabase clients,
  // Prisma) still throws when it is first used.
  console.warn(`[env] ${detail}`);
}

export type Env = z.infer<typeof envSchema>;

/**
 * Validated environment. Optional keys may be undefined outside production;
 * when the schema cannot be satisfied this falls back to the empty parse so a
 * partially configured checkout still boots with one stable type (every
 * public key defaults to "", so hasSupabaseEnv is false and the catalogue
 * degrades to its static placeholders).
 */
export const env: Env = parsedEnv.success ? parsedEnv.data : envSchema.parse({});

/** True when the Supabase public environment is configured. */
export const hasSupabaseEnv =
  env.NEXT_PUBLIC_SUPABASE_URL.length > 0 &&
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length > 0;

/** Alias kept for the public catalogue queries in src/features. */
export const hasSupabase = hasSupabaseEnv;
