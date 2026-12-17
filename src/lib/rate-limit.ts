/**
 * Minimal in-memory rate limiter for the auth actions (Phase 4.1).
 *
 * Sliding window per key backed by a Map. Per-process state: a serverless
 * restart or a second instance resets the counters. That is enough to blunt
 * brute-force sign-in and reset-email abuse; if traffic grows, swap the
 * internals for a shared store (e.g. Upstash) without changing the call
 * sites — they only use checkRateLimit / recordRateLimitHit.
 */

type Window = { hits: number[]; windowMs: number };

const windows = new Map<string, Window>();

/** Upper bound so a long-running process cannot grow the map forever. */
const MAX_KEYS = 10_000;

export type RateLimitCheck =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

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
  const window = getWindow(key, windowMs);
  window.hits = window.hits.filter((t) => t > now - windowMs);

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
