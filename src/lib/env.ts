import { z } from "zod";

/**
 * Public environment values — safe to import anywhere (client included).
 * Only NEXT_PUBLIC_* variables appear here; Next.js inlines them into the
 * client bundle. AGENTS.md §7: environment variables are read ONLY through
 * this module (or env.server.ts), never directly.
 *
 * Values that are absent at build time resolve to empty strings so the
 * placeholder-driven pages still build; server modules that need real values
 * (e.g. Supabase queries) degrade to the static fallbacks documented in
 * docs/TASKS.md §7.
 */

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().default(""),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().default(""),
});

export const env = publicEnvSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
});

/** True when the Supabase public environment is configured. */
export const hasSupabaseEnv =
  env.NEXT_PUBLIC_SUPABASE_URL.length > 0 &&
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length > 0;

export const hasSupabase = hasSupabaseEnv;
