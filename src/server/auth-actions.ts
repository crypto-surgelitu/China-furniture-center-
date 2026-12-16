'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

import { env } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { requireStaffSession } from '@/server/auth';

// Phase 3.13b: staff authentication actions.
//
// `signIn` returns the AAL signal the login form needs to choose between the
// dashboard and the TOTP challenge. `verifyTotp` completes the AAL2 elevation
// for an existing AAL1 staff session. `sendPasswordResetEmail` never reveals
// whether an address is registered. `signOut` clears the session.
//
// NOTE: rate limiting is temporarily not applied here — this repo has no
// shared limiter module (the former imports pointed at files that never
// existed). Add the limiter back once the shared rate-limit utility lands.

const TOTP_REDIRECT = '/admin/login/totp';
const DASHBOARD_REDIRECT = '/admin/dashboard';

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
  email: z.string().trim().email().max(254),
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
  .email('Enter a valid email address.')
  .max(254);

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
  const parsed = signInInputSchema.safeParse({ email, password });

  if (!parsed.success) {
    return {
      success: false,
      error: 'Enter a valid email address and password.',
    };
  }

  const supabase = await createSupabaseServerClient();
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
  // The session is still AAL1 at this point, so the AAL2-enforcing
  // requireStaff() guard cannot be used here; requireStaffSession() still
  // verifies the Supabase session and the active admin_users row.
  const staff = await requireStaffSession();
  if (!staff.ok) {
    throw new Error(
      staff.error.code === 'FORBIDDEN'
        ? 'Staff access required.'
        : 'Your session has ended. Sign in again to continue.',
    );
  }

  const parsed = verifyInputSchema.safeParse({ factorId, otp });

  if (!parsed.success) {
    throw new Error(
      'Enter the 6-digit code from your authenticator app and try again.',
    );
  }

  const supabase = await createSupabaseServerClient();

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

  const supabase = await createSupabaseServerClient();
  // The Supabase error is deliberately ignored: reporting it could reveal
  // whether the address exists or is rate limited; delivery problems are
  // visible in the Supabase auth logs instead.
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo });

  return { success: true, message: GENERIC_RESET_MESSAGE };
}

/**
 * Ends the staff session and returns to the admin login screen.
 * Used as a `<form action={signOut}>` handler in the admin top header.
 */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}
