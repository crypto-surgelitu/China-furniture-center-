'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { requireStaff } from '@/app/(admin)/staff/_auth';
import { env } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit';

// Phase 3.13b: staff authentication actions.
//
// `signIn` returns the AAL signal the login form needs to choose between the
// dashboard and the TOTP challenge. `verifyTotp` completes the AAL2 elevation
// for an existing AAL1 staff session. `sendPasswordResetEmail` never reveals
// whether an address is registered.

const TOTP_REDIRECT = '/admin/login/totp';
const DASHBOARD_REDIRECT = '/staff/dashboard';

const SIGN_IN_IP_LIMIT = { limit: 10, windowMs: 10 * 60 * 1000 };
const SIGN_IN_GLOBAL_LIMIT = { limit: 200, windowMs: 10 * 60 * 1000 };
const VERIFY_USER_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
const VERIFY_GLOBAL_LIMIT = { limit: 100, windowMs: 10 * 60 * 1000 };
const RESET_IP_LIMIT = { limit: 3, windowMs: 15 * 60 * 1000 };
const RESET_GLOBAL_LIMIT = { limit: 50, windowMs: 15 * 60 * 1000 };

export type SignInResult =
  | { success: true; redirectTo: string }
  | { success: false; error: string };

export type VerifyTotpResult = { success: true };

export type PasswordResetResult =
  | { success: true; message: string }
  | { success: false; error: string };

// One answer for every reset request, so the response cannot be used to test
// whether an email address is registered.
const GENERIC_RESET_MESSAGE =
  'If an account exists for that email address, a password reset link is on its way.';

const signInInputSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

const verifyInputSchema = z.object({
  factorId: z.string().trim().uuid(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app.'),
});

const emailInputSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.');

function retryMessage(retryAfterSeconds: number, subject: string): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Too many ${subject}. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}

/**
 * Password sign-in that returns the redirect target instead of navigating.
 *
 * When the account has a verified second factor (current AAL1, next AAL2)
 * the caller is sent to the TOTP challenge; otherwise straight to the staff
 * dashboard.
 */
export async function signIn(
  email: string,
  password: string,
): Promise<SignInResult> {
  const ip = getClientIp({ headers: headers() });

  const ipLimit = checkRateLimit(`sign-in:ip:${ip}`, SIGN_IN_IP_LIMIT);
  const globalLimit = checkRateLimit('sign-in:global', SIGN_IN_GLOBAL_LIMIT);

  if (!ipLimit.allowed || !globalLimit.allowed) {
    return {
      success: false,
      error: retryMessage(
        Math.max(ipLimit.retryAfterSeconds, globalLimit.retryAfterSeconds),
        'sign-in attempts',
      ),
    };
  }

  const parsed = signInInputSchema.safeParse({ email, password });

  if (!parsed.success) {
    return {
      success: false,
      error: 'Enter a valid email address and password.',
    };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // One generic message for every failure mode (wrong email, wrong
    // password, unconfirmed email): never reveal whether an account exists.
    return {
      success: false,
      error: 'Invalid email or password. Please try again.',
    };
  }

  const { data: assurance } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  if (assurance?.currentLevel === 'aal1' && assurance.nextLevel === 'aal2') {
    return { success: true, redirectTo: TOTP_REDIRECT };
  }

  return { success: true, redirectTo: DASHBOARD_REDIRECT };
}

/**
 * Completes a TOTP sign-in: challenges the factor, then verifies the code.
 *
 * Requires an existing AAL1 staff session — the user must have just signed in
 * with their password. `mfa.verify` writes the elevated AAL2 session into the
 * httpOnly Supabase cookies.
 */
export async function verifyTotp(
  factorId: string,
  otp: string,
): Promise<VerifyTotpResult> {
  const staff = await requireStaff();

  const parsed = verifyInputSchema.safeParse({ factorId, otp });

  if (!parsed.success) {
    throw new Error(
      'Enter the 6-digit code from your authenticator app and try again.',
    );
  }

  // A 6-digit code has a small keyspace; cap attempts per account as well as
  // globally before paying for a Supabase round-trip.
  const userLimit = checkRateLimit(
    `mfa-verify:user:${staff.id}`,
    VERIFY_USER_LIMIT,
  );
  const globalLimit = checkRateLimit('mfa-verify:global', VERIFY_GLOBAL_LIMIT);

  if (!userLimit.allowed || !globalLimit.allowed) {
    throw new Error(
      retryMessage(
        Math.max(userLimit.retryAfterSeconds, globalLimit.retryAfterSeconds),
        'verification attempts',
      ),
    );
  }

  const supabase = createClient();

  const { data: assurance } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  if (!assurance || assurance.currentLevel === null) {
    throw new Error('Your session has ended. Sign in again to continue.');
  }

  // Already elevated (for example a retried submission): nothing to verify.
  if (assurance.currentLevel === 'aal2') {
    return { success: true };
  }

  // AAL2 must be the next level (a verified factor must exist).
  if (assurance.currentLevel !== 'aal1' || assurance.nextLevel !== 'aal2') {
    throw new Error(
      'Two-factor sign-in is not available for this session. Sign in again to continue.',
    );
  }

  // auth-js 2.119 has no `challengeType` parameter: the factor type is
  // resolved server-side from `factorId`.
  const { data: challenge, error: challengeError } =
    await supabase.auth.mfa.challenge({ factorId: parsed.data.factorId });

  if (challengeError || !challenge) {
    throw new Error(
      'That authenticator is no longer available. Sign in again and retry.',
    );
  }

  const { error: verifyError } = await supabase.auth.mfa.verify({
    factorId: parsed.data.factorId,
    challengeId: challenge.id,
    // auth-js names the TOTP field `code` (MFAVerifyTOTPParams).
    code: parsed.data.otp,
  });

  if (verifyError) {
    throw new Error(
      'That code is not valid or has expired. Enter the current 6-digit code.',
    );
  }

  return { success: true };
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
  const ip = getClientIp({ headers: headers() });

  // 3 requests per 15 minutes per IP plus a global backstop.
  const ipLimit = checkRateLimit(`password-reset:ip:${ip}`, RESET_IP_LIMIT);
  const globalLimit = checkRateLimit(
    'password-reset:global',
    RESET_GLOBAL_LIMIT,
  );

  if (!ipLimit.allowed || !globalLimit.allowed) {
    return {
      success: false,
      error: retryMessage(
        Math.max(ipLimit.retryAfterSeconds, globalLimit.retryAfterSeconds),
        'password reset requests',
      ),
    };
  }

  const parsed = emailInputSchema.safeParse(email);

  if (!parsed.success) {
    return { success: false, error: 'Enter a valid email address.' };
  }

  // Origin comes from validated env (NEXT_PUBLIC_APP_URL, falling back to
  // NEXT_PUBLIC_SITE_URL and localhost in development).
  const appUrl =
    env.NEXT_PUBLIC_APP_URL ??
    env.NEXT_PUBLIC_SITE_URL ??
    'http://localhost:3000';
  const redirectTo = new URL('/reset-password', appUrl).toString();

  const supabase = createClient();
  // The Supabase error is deliberately ignored: reporting it could reveal
  // whether the address exists or is rate limited; delivery problems are
  // visible in the Supabase auth logs instead.
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo });

  return { success: true, message: GENERIC_RESET_MESSAGE };
}
