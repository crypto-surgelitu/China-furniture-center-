# Admin TOTP Enrollment Steps

> **⚠️ READ FIRST — repository-verified corrections (backend, 2026-12-16).**
> The numbered steps below are the requested procedure. Two repository facts
> change how steps 4–6 actually work today:
>
> 1. **Step 4 — `/admin/login` does not prompt for TOTP enrollment.**
>    `src/app/admin/login/login-form.tsx` is email + password only and the app
>    has no `supabase.auth.mfa.enroll()` call. Signing in with the bypass active
>    establishes an AAL1 session and redirects to `/admin/dashboard`. Enroll the
>    authenticator through the Supabase Dashboard instead — the instruction on
>    record in `docs/ADMIN-CREDENTIALS.md`:
>    **Dashboard → Authentication → Users → select the staff user → Factors**.
> 2. **Step 5 — the bypass flag exists in TWO files; revert BOTH.**
>    - `src/server/auth.ts` (`requireStaff()` — every admin page and action)
>    - `src/server/auth-actions.ts` (`signIn()` — the admin login action)
>
>    Change `const BYPASS_AAL2_TEMPORARILY = true;` to `false` in **both** files.
>    The bypass is already fail-closed in production (`NODE_ENV === "production"`
>    disables it), but an un-reverted flag must still never be committed.
> 3. **Step 6 — a TOTP login cannot succeed yet.**
>    `signIn()` has no `mfa.challengeAndVerify()` call and the login form has no
>    TOTP-code input. After the flags are set to `false`, a correct password
>    yields an AAL1 session and `signIn()` signs it out with "MFA verification is
>    required." — there is no field to enter the code. Until the follow-up ships
>    (tracked in `docs/TASKS.md` §6 — frontend adds the TOTP field/step; backend
>    adds `challengeAndVerify()`), keep the flags local-only and do not deploy.
> 4. **Credentials:** after the first successful login, rotate the bootstrap
>    password and delete the gitignored `docs/ADMIN-CREDENTIALS.md`.

---

## Requested steps

1. Run `pnpm dev`
2. Visit http://localhost:3000/admin/login
3. Login with credentials from `docs/ADMIN-CREDENTIALS.md`
4. Supabase will prompt you to enroll TOTP - scan QR code with authenticator app
5. Once enrolled, REVERT the bypass:
   - Open `src/server/auth.ts`
   - Change `const BYPASS_AAL2_TEMPORARILY = true;` to `false`
6. Test login again - it should now require TOTP code
7. Commit the revert: `git commit -m "security: re-enable AAL2 after TOTP enrollment"`

---

## ⚠️ TEMPORARY BYPASS — detail

- **What the flag does:** `BYPASS_AAL2_TEMPORARILY` skips only the Supabase AAL2
  assurance-level assertion. The Supabase session check, the active
  `admin_users` row check and the role lookup (`requireOwner()` reads the DB
  role) remain in force. RLS remains the second line of defence.
- **Why two files:** AAL2 is checked in `requireStaff()` (all admin pages and
  server actions) and in `signIn()` (login). Both must skip the check for the
  initial admin to sign in without a factor, and both must be reverted.
- **Production guard:** the effective bypass is
  `BYPASS_AAL2_TEMPORARILY && process.env.NODE_ENV !== "production"`, so a
  deployed production build fails closed even if the constant is left `true`.
- **Release blocker:** do not commit, push or deploy with
  `BYPASS_AAL2_TEMPORARILY = true`. Revert both flags first (and rotate the
  bootstrap password). The TOTP challenge step must ship in the same change
  that re-enables AAL2, or the owner will be locked out of `/admin/login`.
