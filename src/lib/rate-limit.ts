/**
 * Minimal in-memory rate limiter for the auth actions (Phase 4.1, hardened
 * in Phase 5.1).
 *
 * Sliding window per key backed by a Map. Per-process state: a serverless
 * restart or a second instance resets the counters. That is enough to blunt
 * brute-force sign-in and reset-email abuse; if traffic grows, swap the
 * internals for a shared store (e.g. Upstash) without changing the call
 * sites — they only use checkRateLimit / recordRateLimitHit.
 *
 * Client IP resolution lives here too (resolveClientIp) so the auth actions
 * stay free of header-parsing details and the parsing can be reasoned about
 * in isolation.
 */

import { isIP } from 'node:net';

type Window = { hits: number[]; windowMs: number };

const windows = new Map<string, Window>();

/** Upper bound so a long-running process cannot grow the map forever. */
const MAX_KEYS = 10_000;

const LOCAL_FALLBACK = 'local';

export type RateLimitCheck =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

/** Minimal header reader shared by Fetch `Headers` and Next `ReadonlyHeaders`. */
export type HeaderReader = {
  get(name: string): string | null;
};

const IPV4_WITH_PORT = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/;
const BRACKETED_IPV6 = /^\[([^\]]+)\](?::\d+)?$/;

/** Normalises one forwarded-for token to a bare IP, or null when invalid. */
function normalizeIp(raw: string): string | null {
  let candidate = raw.trim().replace(/^"|"$/g, '');
  if (candidate.length === 0) return null;

  const bracketed = BRACKETED_IPV6.exec(candidate);
  if (bracketed?.[1]) candidate = bracketed[1];

  const withPort = IPV4_WITH_PORT.exec(candidate);
  if (withPort?.[1]) candidate = withPort[1];

  const family = isIP(candidate);
  if (family === 0) return null;
  return family === 6 ? candidate.toLowerCase() : candidate;
}

/**
 * First valid IP in a comma-separated forwarding header.
 * X-Forwarded-For is ordered client-first, so the left-most valid entry is
 * the original client hop. Malformed or unknown entries are skipped.
 */
export function firstValidForwardedIp(
  headerValue: string | null | undefined,
): string | null {
  if (!headerValue) return null;
  for (const hop of headerValue.split(',')) {
    const ip = normalizeIp(hop);
    if (ip) return ip;
  }
  return null;
}

/**
 * Resolves the client IP used for rate-limit keys.
 *
 * Vercel overwrites `x-forwarded-for` with the client IP at the edge and also
 * sends `x-vercel-forwarded-for` (identical value, not overwritten by a proxy
 * on top of Vercel) and `x-real-ip` — Vercel docs "Request headers", checked
 * 2026-12-17. Those trusted headers are tried first; when they are absent
 * (local dev, self-hosted proxy) the left-most valid `x-forwarded-for` hop is
 * parsed, then `x-real-ip`. A request with no usable forwarding header
 * resolves to "local" so the development loopback bypass can recognise it
 * (production never bypasses; see isLoopbackIp call sites).
 */
export function resolveClientIp(headerBag: HeaderReader): string {
  const candidates = [
    headerBag.get('x-vercel-forwarded-for'),
    headerBag.get('x-forwarded-for'),
    headerBag.get('x-real-ip'),
  ];

  for (const headerValue of candidates) {
    const ip = firstValidForwardedIp(headerValue);
    if (ip) return ip;
  }
  return LOCAL_FALLBACK;
}

/**
 * True for addresses only a local request can carry: loopback IPv4/IPv6,
 * IPv4-mapped loopback and the "local" no-header fallback. Callers must also
 * check NODE_ENV so production never bypasses the limiter.
 */
export function isLoopbackIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  return (
    normalized === LOCAL_FALLBACK ||
    normalized === '::1' ||
    normalized === '0:0:0:0:0:0:0:1' ||
    normalized === '::ffff:7f00:1' ||
    normalized.startsWith('127.') ||
    normalized.startsWith('::ffff:127.')
  );
}

function getWindow(key: string, windowMs: number): Window {
  let window = windows.get(key);
  if (!window) {
    window = { hits: [], windowMs };
    windows.set(key, window);
  }
  return window;
}

/** Drops expired hits; removes empty windows once the map is oversized. */
function prune(now: number): void {
  for (const [key, window] of windows) {
    window.hits = window.hits.filter((t) => t > now - window.windowMs);
    if (window.hits.length === 0) windows.delete(key);
  }
}

/**
 * Peek at the current window without recording an attempt.
 * Returns `allowed: false` plus the seconds until the oldest hit expires
 * when the limit is already reached.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitCheck {
  const window = windows.get(key);
  if (!window) return { allowed: true };

  window.hits = window.hits.filter((t) => t > now - windowMs);
  if (window.hits.length === 0) {
    windows.delete(key);
    return { allowed: true };
  }

  if (window.hits.length >= limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((window.hits[0] + windowMs - now) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true };
}

/** Record one attempt. Call only when the attempt should count. */
export function recordRateLimitHit(
  key: string,
  windowMs: number,
  now = Date.now(),
): void {
  getWindow(key, windowMs).hits.push(now);
  if (windows.size > MAX_KEYS) prune(now);
}
