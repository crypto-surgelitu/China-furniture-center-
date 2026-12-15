import { z } from "zod";

/**
 * SERVER-ONLY environment values. Import this module ONLY from server code
 * (server actions, route handlers, middleware, server components).
 *
 * The `server-only` npm package is not installed (no new dependencies per the
 * owner's Phase 3.2 decision — recorded in docs/TASKS.md §7), so the guard is
 * a runtime check: if this module ever leaks into a client bundle, it throws
 * immediately instead of exposing secrets. The service-role key and the
 * Brevo credentials must never appear in a NEXT_PUBLIC_ variable.
 */

if (typeof window !== "undefined") {
  throw new Error(
    "env.server.ts must not be imported into client components (secrets boundary).",
  );
}

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(""),
  BREVO_API_KEY: z.string().default(""),
  BREVO_WEBHOOK_SECRET: z.string().default(""),
  // Verified Brevo sender address (INTEGRATIONS.md §3.2: the business
  // mailbox verified in Brevo). Without it the provider is never called —
  // sendEnquiryEmails mock-logs instead.
  BREVO_SENDER_EMAIL: z
    .string()
    .trim()
    .refine((v) => v === "" || v.includes("@"), "BREVO_SENDER_EMAIL must be an email address")
    .default(""),
  // Current official Brevo webhook ingress ranges (help.brevo.com article
  // 15127404548498, verified 2026-12-15): 1.179.112.0/20 and
  // 172.246.240.0/20. Set to "" to skip the IP check (local development) —
  // the webhook handler fails closed when empty in production.
  BREVO_WEBHOOK_IPS: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === "" ||
        v
          .split(",")
          .every((r) => /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\/\d{1,2}$/.test(r.trim())),
      "BREVO_WEBHOOK_IPS must be a comma-separated CIDR list",
    )
    .default("1.179.112.0/20,172.246.240.0/20"),
});

export const serverEnv = serverEnvSchema.parse({
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  BREVO_API_KEY: process.env.BREVO_API_KEY,
  BREVO_WEBHOOK_SECRET: process.env.BREVO_WEBHOOK_SECRET,
  BREVO_SENDER_EMAIL: process.env.BREVO_SENDER_EMAIL,
  BREVO_WEBHOOK_IPS: process.env.BREVO_WEBHOOK_IPS,
});

/** True when the service-role key is available for elevated operations. */
export const hasServiceRoleKey = serverEnv.SUPABASE_SERVICE_ROLE_KEY.length > 0;
