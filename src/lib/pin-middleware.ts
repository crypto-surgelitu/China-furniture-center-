import { cookies } from 'next/headers';

import { env } from '@/lib/env';

/**
 * Admin PIN gate cookie check (Phase 12b).
 *
 * Server-only helper: it reads the request cookies through `next/headers`, so
 * it can be called from Server Components, Server Actions and Route Handlers.
 * It must never be imported by a client component, and the edge proxy cannot
 * use it (`next/headers` is unavailable there; the proxy only refreshes the
 * Supabase session).
 *
 * The cookie holds the random UUID issued by `verifyPin()` after a successful
 * PIN check. It is NOT the PIN and it is not an authorization credential: the
 * staff session (Supabase Auth) plus `requireStaff()` remain the real access
 * control. This check is a pre-login gate signal only.
 */

export const PIN_COOKIE_NAME = 'admin_pin_verified';

/** Owner spec: 8 hours. Kept here so issue and clear sites cannot drift. */
export const PIN_COOKIE_MAX_AGE_SECONDS = 8 * 60 * 60;

// crypto.randomUUID() always returns a v4 UUID.
const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * True when the PIN gate must stand in front of `/admin/login`.
 *
 * A configured `ADMIN_ACCESS_PIN` always enables the gate. In production an
 * unset PIN also keeps it enabled: `verifyPin()` fails closed there, so a
 * missing deployment variable can never silently remove the gate (Phase 12b).
 * Outside production with no PIN the gate is disabled (Phase 12b rule; also
 * used by `signOut()` to pick the post-sign-out screen — Phase 12d).
 */
export function isPinGateEnabled(): boolean {
  if (env.ADMIN_ACCESS_PIN) return true;
  return process.env.NODE_ENV === 'production';
}

/**
 * True when the visitor already passed the PIN gate (or the gate is disabled
 * outside production), false otherwise.
 */
export async function checkPinCookie(): Promise<boolean> {
  if (!isPinGateEnabled()) {
    return true;
  }

  const cookieStore = await cookies();
  const value = cookieStore.get(PIN_COOKIE_NAME)?.value ?? '';

  return UUID_V4_PATTERN.test(value);
}
