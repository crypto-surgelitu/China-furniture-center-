import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { env, hasSupabaseEnv } from "@/lib/env";
import { hasServiceRoleKey, serverEnv } from "@/lib/env.server";
import type { AppDatabase } from "@/types/database-rpc";

/**
 * Server-side Supabase clients (owner-directed file name, Phase 3.2).
 *
 * - createSupabasePublicClient(): anonymous client WITHOUT request cookies.
 *   Used for public catalogue/settings reads so those pages can still be
 *   statically prerendered (cookies() would force every route dynamic).
 * - createSupabaseServerClient(): session-aware client (anon/publishable key
 *   + the request's auth cookies). RLS remains fully enforced — this is the
 *   client for staff mutations, auth flows and staff queries.
 * - createSupabaseAdminClient(): service-role client WITHOUT session cookies
 *   for the few elevated operations that need it (enquiry audit RPC). Never
 *   used for session reads, never exposed to the browser.
 *
 * New clients are created per request (AGENTS.md §8; @supabase/ssr docs).
 * When the public Supabase env is not configured, queries degrade to the
 * static placeholder fallbacks (docs/TASKS.md §7).
 */

export function hasSupabase(): boolean {
  return hasSupabaseEnv;
}

/** Anonymous client — public reads only (RLS: published rows). */
export function createSupabasePublicClient() {
  return createClient<AppDatabase>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<AppDatabase>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component: cookie writes are not allowed
            // there. The middleware refreshes sessions for page requests, so
            // this is safe to ignore (Supabase SSR canonical pattern).
          }
        },
      },
      // @supabase/ssr defaults to httpOnly:false/secure:false (verified in
      // the installed package) — staff session cookies must be httpOnly.
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      },
    },
  );
}

/** Service-role client — server-only elevated operations. */
export function createSupabaseAdminClient() {
  if (!hasServiceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set; the admin client cannot be created.",
    );
  }

  return createClient<AppDatabase>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
