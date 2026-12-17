'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

import { env } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase-server';

// Phase 3.13b: staff authentication actions.
//
// Admin login is password-only (owner decision, 2026-12-17): `signIn` always
// routes active staff to the dashboard. `sendPasswordResetEmail` never
// reveals whether an address is registered. `signOut` clears the session.
//
// NOTE: rate limiting is temporarily not applied here — this repo has no
// shared limiter module (the former imports pointed at files that never
// existed). Add the limiter back once the shared rate-limit utility lands.

const DASHBOARD_REDIRECT = '/admin/dashboard';

export type SignInResult =
  | { success: true; redirectTo: string }
  | { success: false; error: string };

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

const emailInputSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254);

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
