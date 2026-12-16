import { z } from 'zod';

// Environment contract (AGENTS.md Section 7: environment variables are read
// only through this module and validated with Zod at startup).
//
// Only variables the application reads today are required. Integrations that
// are scaffolded but not wired yet (R2, Brevo, Sentry, the tracker session
// secret) stay optional so the app boots on a checkout without those
// credentials; each must be promoted to required in the change that starts
// depending on it. Turnstile is optional on purpose — see the note below.
//
// A value that is present but empty is treated as unset, which is how
// `.env.local` expresses "not configured yet".

const optionalString = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().min(1).optional()
);

const optionalUrl = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().url().optional()
);

const optionalEmail = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().email().optional()
);

const envSchema = z.object({
  // Supabase: Postgres, Auth and Storage. The service role key is server-only
  // (AGENTS.md Section 8) and must never move into a NEXT_PUBLIC_ variable or
  // reach the client bundle.
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  // Public origin used for canonical URLs, sitemap entries and share links.
  NEXT_PUBLIC_SITE_URL: optionalUrl,

  // Public application origin used for auth email redirects (password reset
  // links). Falls back to NEXT_PUBLIC_SITE_URL when unset.
  NEXT_PUBLIC_APP_URL: optionalUrl,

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

  // Observability (not wired).
  SENTRY_DSN: optionalUrl,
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
    .default('/staff-access'),
  STAFF_GATE_PIN: z
    .preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? undefined : value,
      z.string().min(6, 'STAFF_GATE_PIN must be at least 6 characters').max(64).optional()
    ),
});

const parsedEnv = envSchema.safeParse(process.env);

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

/**
 * Validated environment. Optional keys may be undefined outside production;
 * when the schema cannot be satisfied in development this falls back to the
 * relaxed parse so a partially configured checkout still boots.
 */
export const env = parsedEnv.success
  ? parsedEnv.data
  : (() => {
      const relaxed = envSchema.partial().safeParse(process.env);
      return relaxed.success ? relaxed.data : {};
    })();
