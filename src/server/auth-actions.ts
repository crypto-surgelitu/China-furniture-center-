'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { env } from '@/lib/env';
import { isPinGateEnabled, PIN_COOKIE_NAME } from '@/lib/pin-middleware';
import {
  checkRateLimit,
  isLoopbackIp,
  recordRateLimitHit,
  resolveClientIp,
} from '@/lib/rate-limit';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { requireStaffSession } from '@/server/auth';

// Phase 3.13b: staff authentication actions.
//
// Admin login is password-only (owner decision, 2026-12-17): `signIn` always
// routes active staff to the dashboard. `sendPasswordResetEmail` never
// reveals whether an address is registered. `signOut` clears the session and
// `updatePassword` sets a new password for the current (possibly recovery)
// session.
//
// Rate limiting (Phase 4.1, hardened Phase 5.1): the in-memory sliding-window
// limiter (@/lib/rate-limit) guards signIn (5 attempts / 15 min, failures
// counted) and sendPasswordResetEmail (3 attempts / 15 min, sends counted),
// keyed by email and client IP. The client IP is resolved from the trusted
// Vercel forwarding headers / the left-most valid x-forwarded-for hop.
// Per-process state — a serverless restart resets the counters. Enough to
// blunt brute force; swap the limiter internals for a shared store later
// without changing these call sites. Loopback requests in development skip
// the limiter; production always enforces it.

const DASHBOARD_REDIRECT = '/admin/dashboard';

export type SignInResult =
  | { success: true; redirectTo: string }
  | { success: false; error: string };

export type PasswordResetResult =
  | { success: true; message: string }
  | { success: false; error: string };

export type UpdatePasswordResult =
  | { success: true; message: string }
  | { success: false; error: string };

// One answer for every reset request, so the response cannot be used to test
// whether an email address is registered.
const GENERIC_RESET_MESSAGE =
  'If an account exists for that email address, a password reset link is on its way.';

const SIGN_IN_LIMIT = 5;
const SIGN_IN_WINDOW_MS = 15 * 60 * 1000;
const RESET_LIMIT = 3;
const RESET_WINDOW_MS = 15 * 60 * 1000;

const signInInputSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

const emailInputSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254);

// Mirrors the reset-password form contract (1–200, no invented strength
// policy) — the server just enforces the same bounds the client shows.
const newPasswordSchema = z.string().min(1, 'Password is required.').max(200);

/** Client IP from the request headers (Vercel / x-forwarded-for aware). */
async function clientIp(): Promise<string> {
  return resolveClientIp(await headers());
}

/**
 * Local development convenience only: loopback clients (localhost /
 * 127.0.0.1 / ::1, or no proxy header) skip the limiter so local testing is
 * never locked out. Production always enforces the limit.
 */
function bypassRateLimitForLocalDev(ip: string): boolean {
  return process.env.NODE_ENV !== 'production' && isLoopbackIp(ip);
}

function rateLimitKeys(
  scope: 'signin' | 'reset',
  email: string,
  ip: string,
): { email: string; ip: string } {
  return { email: `auth:${scope}:${email}`, ip: `auth:${scope}:ip:${ip}` };
}

/**
 * Password sign-in that returns the redirect target instead of navigating.
 *
 * Admin login is password-only: every active staff account goes straight to
 * the dashboard (see docs/DECISIONS.md, 2026-12-17).
 */
export async function signIn(
  email: string,
  password: string,
): Promise<SignInResult> {
  const parsed = signInInputSchema.safeParse({ email, password });

  if (!parsed.success) {
    return {
      success: false,
      error: 'Enter a valid email address and password.',
    };
  }

  const ip = await clientIp();
  const keys = rateLimitKeys('signin', parsed.data.email.toLowerCase(), ip);
  const skipRateLimit = bypassRateLimitForLocalDev(ip);

  if (!skipRateLimit) {
    const emailCheck = checkRateLimit(
      keys.email,
      SIGN_IN_LIMIT,
      SIGN_IN_WINDOW_MS,
    );
    const ipCheck = checkRateLimit(keys.ip, SIGN_IN_LIMIT, SIGN_IN_WINDOW_MS);
    const blocked = !emailCheck.allowed
      ? emailCheck
      : !ipCheck.allowed
        ? ipCheck
        : null;
    if (blocked && !blocked.allowed) {
      const minutes = Math.max(1, Math.ceil(blocked.retryAfterSeconds / 60));
      return {
        success: false,
        error: `Too many sign-in attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      };
    }
  }

  // Failed credentials and non-staff sessions both count against the limit.
  const recordFailure = (): void => {
    if (skipRateLimit) return;
    recordRateLimitHit(keys.email, SIGN_IN_WINDOW_MS);
    recordRateLimitHit(keys.ip, SIGN_IN_WINDOW_MS);
  };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // One generic message for every failure mode (wrong email, wrong
    // password, unconfirmed email): never reveal whether an account exists.
    recordFailure();
    return {
      success: false,
      error: 'Invalid email or password. Please try again.',
    };
  }

  // The session must map to an ACTIVE admin_users row — an authenticated
  // account without a staff row is not staff, so it gets no session.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: staffRow } = user
    ? await supabase
        .from('admin_users')
        .select('id, is_active')
        .eq('id', user.id)
        .maybeSingle()
    : { data: null };

  if (!staffRow || !staffRow.is_active) {
    await supabase.auth.signOut();
    recordFailure();
    return {
      success: false,
      error: 'Invalid email or password. Please try again.',
    };
  }

  // Password-only policy: do not divert accounts with an enrolled factor to
  // the TOTP challenge, because requireStaff() no longer enforces AAL2. A
  // TOTP redirect without enforcement would be false assurance.
  return { success: true, redirectTo: DASHBOARD_REDIRECT };
}

/**
 * Sends a password reset email.
 *
 * The response is identical for every valid email address and for every
 * Supabase outcome, so it cannot be used to discover registered accounts.
 */
export async function sendPasswordResetEmail(
  email: string,
): Promise<PasswordResetResult> {
  const parsed = emailInputSchema.safeParse(email);

  if (!parsed.success) {
    return { success: false, error: 'Enter a valid email address.' };
  }

  // Sends are counted, not failures — the goal is to stop reset-email
  // flooding — and the throttled answer stays identical to a real send so
  // the visitor learns nothing (whether the address exists or was limited).
  const ip = await clientIp();
  const keys = rateLimitKeys('reset', parsed.data, ip);
  if (!bypassRateLimitForLocalDev(ip)) {
    const emailCheck = checkRateLimit(keys.email, RESET_LIMIT, RESET_WINDOW_MS);
    const ipCheck = checkRateLimit(keys.ip, RESET_LIMIT, RESET_WINDOW_MS);
    if (!emailCheck.allowed || !ipCheck.allowed) {
      return { success: true, message: GENERIC_RESET_MESSAGE };
    }
    recordRateLimitHit(keys.email, RESET_WINDOW_MS);
    recordRateLimitHit(keys.ip, RESET_WINDOW_MS);
  }

  // Origin comes from validated env (NEXT_PUBLIC_APP_URL, falling back to
  // NEXT_PUBLIC_SITE_URL and localhost in development).
  const appUrl =
    env.NEXT_PUBLIC_APP_URL ??
    env.NEXT_PUBLIC_SITE_URL ??
    'http://localhost:3000';
  const redirectTo = new URL('/reset-password', appUrl).toString();

  const supabase = await createSupabaseServerClient();
  // The Supabase error is deliberately ignored: reporting it could reveal
  // whether the address exists or is rate limited; delivery problems are
  // visible in the Supabase auth logs instead.
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo });

  return { success: true, message: GENERIC_RESET_MESSAGE };
}

/**
 * Sets a new password for the current session (Phase 4.1).
 *
 * Requires a valid session first — a signed-in staff user or the recovery
 * session established by the emailed reset link (supabase-js documents this
 * exact flow: after the reset redirect, call `auth.updateUser({ password })`).
 * An expired or missing session gets a plain error, never a throw.
 */
export async function updatePassword(
  newPassword: string,
): Promise<UpdatePasswordResult> {
  const parsed = newPasswordSchema.safeParse(newPassword);

  if (!parsed.success) {
    return { success: false, error: 'Enter a valid new password.' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return {
      success: false,
      error: 'Your reset link is invalid or has expired. Request a new one.',
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data });

  if (error) {
    return {
      success: false,
      error: 'Unable to update the password. Please try again.',
    };
  }

  return {
    success: true,
    message: 'Password updated. You can now sign in with your new password.',
  };
}

/**
 * Staff password change (Phase 4.3 final scope): the live staff session is
 * the only proof of identity — Supabase's `updateUser({ password })` on an
 * authenticated session is the supported path, so no current-password
 * verification is performed (and none is invented). `requireStaffSession()`
 * guarantees a valid session mapped to an ACTIVE admin_users row.
 */
export async function updateStaffPassword(
  newPassword: string,
): Promise<UpdatePasswordResult> {
  // Staff-only action: check the session before validating input so an
  // unauthenticated caller always gets the same plain refusal.
  const staff = await requireStaffSession();
  if (!staff.ok) {
    return { success: false, error: 'Sign in to continue.' };
  }

  const parsed = newPasswordSchema.safeParse(newPassword);
  if (!parsed.success) {
    return { success: false, error: 'Enter a valid new password.' };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, message: 'Password updated.' };
}

/**
 * Ends the staff session and returns to the admin login screen.
 * Used as a `<form action={signOut}>` handler in the admin top header.
 */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  // Phase 12b: also expire the admin PIN gate cookie, so the next visit starts
  // from the PIN screen again (maxAge 0 + empty value).
  const cookieStore = await cookies();
  cookieStore.set(PIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  // Phase 12d: the PIN cookie was just cleared, so the gate is the correct
  // next screen whenever it is active. Redirecting to /admin/login instead
  // lets that page's server guard answer with a redirect to /admin/gate
  // while the App Router is navigating, and the client router caches that
  // redirect: the next successful PIN submit (router.push('/admin/login'))
  // replays it and bounces the visitor back to the gate. Going straight to
  // the gate keeps the client route cache clean; a PIN-less development
  // checkout (gate disabled) still goes to /admin/login.
  redirect(isPinGateEnabled() ? '/admin/gate' : '/admin/login');
}
