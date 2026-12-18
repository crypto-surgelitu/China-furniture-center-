'use server';

import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

import { cookies, headers } from 'next/headers';
import { z } from 'zod';

import { env } from '@/lib/env';
import {
  PIN_COOKIE_MAX_AGE_SECONDS,
  PIN_COOKIE_NAME,
} from '@/lib/pin-middleware';
import {
  checkRateLimit,
  isLoopbackIp,
  recordRateLimitHit,
  resolveClientIp,
} from '@/lib/rate-limit';

// Phase 12b: admin PIN gate.
//
// A single server-side verification action. The PIN lives only in the
// server-only ADMIN_ACCESS_PIN environment variable (never in the client
// bundle, never in a NEXT_PUBLIC_ variable). A successful check issues a
// short-lived httpOnly cookie whose value is a random UUID — never the PIN
// itself. The gate is defense in depth: Supabase Auth and requireStaff()
// remain the authorization layer (AGENTS.md Section 8).

export type PinVerificationResult =
  | { success: true }
  | { success: false; error: string };

// Same in-memory sliding-window limiter as the staff sign-in action: 5 failed
// attempts per 15 minutes per client IP. A 4–8 digit PIN without a limiter is
// brute-forceable in minutes.
const PIN_ATTEMPT_LIMIT = 5;
const PIN_WINDOW_MS = 15 * 60 * 1000;

const pinInputSchema = z.string().min(1).max(128);

/** Fixed-length digest so timingSafeEqual never throws on unequal inputs. */
function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export async function verifyPin(pin: string): Promise<PinVerificationResult> {
  const expectedPin = env.ADMIN_ACCESS_PIN;

  // No PIN configured: the gate is disabled in development. In production it
  // fails closed, so a missing environment variable can never silently remove
  // the gate.
  if (!expectedPin) {
    if (process.env.NODE_ENV !== 'production') {
      return { success: true };
    }
    return { success: false, error: 'Access is not configured.' };
  }

  const parsed = pinInputSchema.safeParse(pin);
  if (!parsed.success) {
    return { success: false, error: 'Invalid PIN.' };
  }

  const headerBag = await headers();
  const clientIp = resolveClientIp(headerBag);
  const rateKey = `admin-pin:${clientIp}`;
  // Development loopback requests skip the limiter (same policy as signIn) so
  // local testing cannot lock the developer out; production always enforces.
  const isDevLoopback =
    process.env.NODE_ENV !== 'production' && isLoopbackIp(clientIp);

  if (!isDevLoopback) {
    const limit = checkRateLimit(rateKey, PIN_ATTEMPT_LIMIT, PIN_WINDOW_MS);
    if (!limit.allowed) {
      return {
        success: false,
        error: 'Too many attempts. Please wait a few minutes and try again.',
      };
    }
  }

  // Hash both sides first so timingSafeEqual always receives 32-byte buffers
  // (it throws on a length mismatch) and the comparison time does not depend
  // on the PIN length.
  const matches = timingSafeEqual(sha256(parsed.data), sha256(expectedPin));

  if (!matches) {
    if (!isDevLoopback) {
      recordRateLimitHit(rateKey, PIN_WINDOW_MS);
    }
    return { success: false, error: 'Invalid PIN.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(PIN_COOKIE_NAME, randomUUID(), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: PIN_COOKIE_MAX_AGE_SECONDS,
  });

  return { success: true };
}
