# Admin Setup and Login Policy

> **Current policy (2026-12-17):** Admin auth is password-only. TOTP/AAL2 is disabled and not required for staff login. The temporary `BYPASS_AAL2_TEMPORARILY` flag and AAL2 assertion were removed from `src/server/auth.ts` (Phase 3.14); `signIn()` always routes active staff to `/admin/dashboard`, and `verifyTotp()` plus the `/admin/login/totp` routes were removed (Phase 3.15).

## Sign-in steps

1. Run `pnpm dev` (or open the deployed admin URL).
2. Visit `/admin/login`.
3. Sign in with the staff email and password provided by the owner. Store bootstrap credentials in a password manager, rotate the bootstrap password after first login, and remove any plaintext copy from disk.
4. No TOTP enrollment or authenticator code is requested.

## Access requirements

- Staff access is invite-only through Supabase Auth; public sign-up is disabled.
- Staff accounts are created by the owner in Supabase Auth and mapped to an ACTIVE `admin_users` row. Non-staff or inactive accounts are signed out with the generic error.
- Every admin page and server action calls `requireStaff()`; Row Level Security remains the second line of defence.
- Password reset can be requested at `/admin/login/forgot-password`; the `/reset-password` password-update step is not yet wired (tracked in `docs/TASKS.md`).

## TOTP/AAL2 history (disabled)

- The temporary `BYPASS_AAL2_TEMPORARILY` flag and the `mfa.getAuthenticatorAssuranceLevel()` AAL2 check were removed from `src/server/auth.ts`.
- `verifyTotp()` was removed from `src/server/auth-actions.ts` and the `/admin/login/totp` routes were removed by the frontend.
- TOTP can be re-enabled later via a desktop authenticator (no phone required). Re-enabling requires enrolling a factor in Supabase Auth (Dashboard → Authentication → Users → Factors), restoring an AAL2 check in `requireStaff()`, re-adding the TOTP action, and restoring the TOTP login step.
