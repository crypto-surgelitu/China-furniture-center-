/**
 * The shared server-action result contract (docs/API.md §1).
 *
 * Every server action returns `{ ok: true, data }` or
 * `{ ok: false, error: { code, message, fieldErrors? } }`. Error messages are
 * plain and safe — internal details never reach the UI (AGENTS.md §7).
 */

export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "CAPTCHA_FAILED"
  | "UPLOAD_INVALID"
  | "UPLOAD_TOO_LARGE"
  | "INTERNAL";

export type ActionError = {
  code: ErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError };

export function failure<T = never>(
  code: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<T> {
  return { ok: false, error: { code, message, fieldErrors } };
}

export function success<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}
