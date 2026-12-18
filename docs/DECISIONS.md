# docs/DECISIONS.md: Architecture and configuration decision records

Shared file (AGENTS.md Section 14). Each entry records a decision, its reason, the alternatives considered and the impact. One entry per decision, newest first.

Status values: **accepted** (implemented or approved), **proposed** (owner decision needed).

Earlier scaffold decisions that no longer apply have been removed. This file starts from the furniture catalogue baseline.

---

## 2026-12-18 — signOut redirects straight to the PIN gate while active (Phase 12d)

**Decision:** `signOut()` (`src/server/auth-actions.ts`) sends the browser to `/admin/gate` whenever the PIN gate is active (configured `ADMIN_ACCESS_PIN`, or production where an unset PIN fails closed) and to `/admin/login` only when the gate is disabled in development. The rule lives in one exported helper, `isPinGateEnabled()` (`src/lib/pin-middleware.ts`), shared with `checkPinCookie()`.

**Reason:** Phase 12d live diagnosis of the admin password-change chain: after `signOut()` redirected to `/admin/login`, that page's server guard (`checkPinCookie()`) answered with a redirect to `/admin/gate` while the App Router client was navigating. The client router cached that redirect, so the next successful PIN submit (`router.push('/admin/login')` from the gate form) replayed it and bounced the visitor back to `/admin/gate` (verified live with a timeline of `within-document -> /admin/login` then `within-document -> /admin/gate` plus repeated `/admin/gate?_rsc` fetches, while the PIN cookie was set and received on the login RSC request). Redirecting straight to the gate removes the redirect chain; live re-test confirmed the PIN submit now lands on `/admin/login` and stays.

**Alternatives:** Leaving `signOut()` on `/admin/login` and working around in the gate's client form with a full document navigation (rejected: frontend-owned file, treats the symptom); router-cache/staleTimes tuning (rejected: broad config change, no config changes allowed in this phase).

**Impact:** `src/server/auth-actions.ts` (`signOut` redirect target), `src/lib/pin-middleware.ts` (new `isPinGateEnabled()` helper; `checkPinCookie()` delegates to it with identical semantics). No change to `updateStaffPassword`, the Settings password form, RLS, schema or dependencies. `docs/API.md` §2/§2.1 updated.

---

## 2026-12-18 — Admin PIN gate (Phase 12b): env PIN, timing-safe check, 8-hour httpOnly UUID cookie

**Decision:** Add an optional, server-only `ADMIN_ACCESS_PIN` (read through `src/lib/env.ts`) and a server action `verifyPin(pin)` in `src/server/pin-actions.ts`. The comparison is timing-safe: the submitted PIN and the configured PIN are both SHA-256 digested and compared with `crypto.timingSafeEqual` on fixed 32-byte buffers (raw `timingSafeEqual` throws on unequal lengths, and an explicit length pre-check would leak the PIN length). A successful check sets `admin_pin_verified` to `crypto.randomUUID()` — never the PIN — with `httpOnly`, `Secure`, `SameSite=Lax`, `path=/` and `maxAge` 28800 (8 hours). `checkPinCookie()` in `src/lib/pin-middleware.ts` validates the UUID shape and is server-only. `signOut()` expires the cookie. Failed attempts are limited to 5 per 15 minutes per client IP with the existing in-memory limiter; loopback requests in development skip it (same policy as `signIn`). When `ADMIN_ACCESS_PIN` is unset the gate is disabled **outside production** and **fails closed in production** (`Access is not configured.`), so a missing deployment variable can never silently remove the gate.

**Reason:** Owner task Phase 12b: a pre-login PIN gate in front of the admin area, with no new dependencies, no schema change and no UI work in this phase.

**Alternatives:** Comparing raw `Buffer.from` values directly (rejected: `timingSafeEqual` throws on unequal lengths, and a length pre-check leaks PIN length); storing the PIN or a session server-side (rejected: owner specified an env var and a stateless cookie); fail-open in production when unset (rejected: would turn a deployment mistake into an auth bypass).

**Impact:** `src/lib/env.ts`, `src/server/pin-actions.ts` (new), `src/lib/pin-middleware.ts` (new), `src/server/auth-actions.ts` (`signOut` clears the cookie), `.env.example`, `docs/API.md`, `docs/TASKS.md`. No database, schema or dependency changes. The cookie is a gate signal, not an authorization credential — Supabase Auth + `requireStaff()` remain the access-control layer. Note: the older `STAFF_GATE_PIN` / `STAFF_LOGIN_PATH` env entries are dead scaffolding (no reader exists; the referenced `src/server/security/staff-gate.ts` does not exist) and are left untouched for a separate cleanup.

**Status:** accepted.

---

## 2026-12-18 — Sentry error monitoring (Phase 11c): @sentry/nextjs v11, no source-map upload in repo

**Decision:** Add `@sentry/nextjs` ^11.28.0 (peer-verified against Next 16.5.1) with the v11 App Router layout: `src/instrumentation-client.ts` (browser SDK, exports `onRouterTransitionStart`), `src/sentry.server.config.ts` and `src/sentry.edge.config.ts` (server-only `SENTRY_DSN`), `src/instrumentation.ts` (`register()` per `NEXT_RUNTIME` + `onRequestError = Sentry.captureRequestError`), `next.config.ts` wrapped with `withSentryConfig` (additive edit — all existing settings preserved) and `src/app/global-error.tsx` (root boundary: reports to Sentry, then a branded fallback). `tracesSampleRate: 0.1` on all three runtimes (owner-approved). DSNs are read through `src/lib/env.ts` (`SENTRY_DSN`, new `NEXT_PUBLIC_SENTRY_DSN`), both optional so a checkout without Sentry credentials still builds. Source-map upload is OFF (`sourcemaps.upload: false`, `injectDebugIds: false`) because it needs CI-only secrets (`SENTRY_AUTH_TOKEN` / `SENTRY_ORG` / `SENTRY_PROJECT`) that must never appear in the repo, in any `NEXT_PUBLIC_` variable or in a committed file; enabling it is a later CI step. The only direct `process.env` read outside `src/lib/env.ts` is `process.env.NEXT_RUNTIME` in `src/instrumentation.ts` — a framework-injected variable required by the official SDK integration pattern (Sentry Next.js manual-setup docs, checked 2026-12-18).

**Reason:** Owner task (Phase 11c): catch runtime errors in the browser, Node.js server and Edge proxy runtimes; root-layout crashes are only visible through a global error boundary. Sentry is already anticipated in ARCHITECTURE.md §12. The SDK surface was verified against the installed v11 types and the official manual-setup docs instead of coding from memory — v11 renamed the client bootstrap to `instrumentation-client.ts` (no `sentry.client.config.ts` support, verified in the SDK source) and deprecated `sourcemaps.disable` in favour of `sourcemaps.upload: false`.

**Alternatives:** v8/v9 layout with `sentry.client.config.ts` (rejected: not supported by the installed v11 SDK); wiring source-map upload now (rejected: owner security rule — auth secrets are CI-only); the `sentry init` wizard (rejected: owner required manual, fully reviewable wiring with no handoff code in any file).

**Impact:** `src/instrumentation*.ts`, `src/sentry.*.config.ts`, `src/app/global-error.tsx`, `next.config.ts`, `src/lib/env.ts`, `.env.example`, `INTEGRATIONS.md`, `docs/STACK.md`, `docs/TASKS.md`. No database or API surface changes.

**Status:** accepted.

---

## 2026-12-17 — Admin auth = password-only; AAL2/TOTP gate removed from `requireStaff()`

**Decision:** Owner directive (recorded verbatim): "Admin auth = password-only; AAL2/TOTP gate removed from `requireStaff()`; bypass flag set to false. TOTP can be re-enabled later via a desktop authenticator (no phone required)." In implementation the bypass constant was deleted outright (not left in source), the `mfa.getAuthenticatorAssuranceLevel()` assertion was deleted from `requireStaff()`, and `requireStaff()` now delegates directly to `requireStaffSession()` (valid Supabase session mapped to an ACTIVE `admin_users` row). `signIn()` always routes active staff to `/admin/dashboard` — no TOTP redirect, because a challenge the guard does not enforce would be false assurance. `verifyTotp()` and the `/admin/login/totp` routes were removed in Phase 3.15; TOTP can be re-enabled later via a desktop authenticator (no phone required). `src/server/auth-actions.ts` had no bypass flag.

**Reason:** Owner directive (2026-12-17). The owner account has no TOTP factor enrolled in Supabase and the app has no in-app enrollment flow, so flipping the bypass to `false` alone would fail `requireStaff()` with "MFA verification is required." and lock the owner out of every admin page. The owner chose standard password login over mandatory TOTP.

**Alternatives:** Set the bypass flag to `false` and enforce TOTP (rejected: owner chose password-only login; would lock out until a factor is enrolled via Supabase Dashboard → Authentication → Users → Factors); keep the dev-only bypass (rejected: an un-reverted bypass flag must not remain in the tree).

**Impact:** `src/server/auth.ts`, `src/server/auth-actions.ts`, `docs/API.md` staff auth section, `docs/TASKS.md`. `signIn()` returns `/admin/dashboard` for all active staff; `verifyTotp()` was removed in Phase 3.15 and the `/admin/login/totp` routes were deleted by the frontend (`ba8d9ad`). `requireStaff()` no longer rejects AAL1 sessions, which supersedes the AAL2-enforcement statements in the 2026-12-15 entries for v1. `docs/ADMIN-CREDENTIALS.md` stays on disk (gitignored, never tracked in git) so the owner retains the bootstrap password. `docs/ADMIN-SETUP.md`, `AGENTS.md`, `ARCHITECTURE.md` and `INTEGRATIONS.md` were reconciled to the password-only policy in Phase 3.15.

**Status:** accepted.

---

## 2026-12-16 — Admin forms standard: React Hook Form + Zod

**Decision:** All new admin forms will use React Hook Form (RHF) + Zod. The public EnquiryForm migration is deferred to Phase 3 final cleanup.

**Reason:** An auditor flagged the manual `FormData` handling as a deviation from the approved stack (AGENTS.md Section 3). RHF + Zod provides type safety, field-level validation, and better performance for complex forms. The decision came with the Phase 3.6 owner brief ("NEW STANDARD: All admin forms must use React Hook Form (RHF) + Zod"); the dependencies (`react-hook-form`, `@hookform/resolvers`, `zod`) were already installed but unused.

**Alternatives:** Keep manual `FormData` + server-only Zod (rejected: no client-side field validation, flagged as a stack deviation); apply RHF only to large forms (rejected: inconsistent patterns per screen).

**Impact:** Every admin form built from Phase 3.6 on (product create/edit, category editor, settings, filters) uses `useForm` + `zodResolver` with schemas shared from `src/features/*/schemas.ts`. `EnquiryForm` keeps its current behaviour until the cleanup pass migrates it.

**Status:** accepted.

---

## 2026-12-16 — Admin panel responsive pattern

**Decision:** Admin nav = fixed sidebar at lg+ / horizontal snap-scroll strip below lg; tables scroll inside their own containers; no drawer or hamburger. Recorded in DESIGN.md Section 10 ("Admin panel responsive") and implemented once in `src/components/admin/admin-nav.tsx`; future admin screens must not re-decide it.

**Reason:** The Stitch admin exports are desktop-only; the owner defined the small-screen behaviour once for the whole panel so every screen stays consistent.

**Alternatives:** Hamburger drawer (rejected: adds open/close state and an overlay); per-screen responsive improvisation (rejected: drift between screens).

**Impact:** All admin screens reuse `AdminShell`/`AdminNav`; page-level horizontal scrolling is never allowed — only the nav strip and data tables scroll, inside their own containers.

**Status:** accepted.

---

## 2026-12-15 — Phase 3.4: first staff account, admin CRUD read action, gitignored credentials file

**Decision:** Three Phase 3.4 decisions, per owner directive:

1. **First staff account created through the local bootstrap script.** `scripts/create-admin.mjs` was executed with `SUPABASE_URL` derived from `NEXT_PUBLIC_SUPABASE_URL` (the script requires `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`; `.env.local` held the service-role key but not the `SUPABASE_URL` name). The script remains untracked (`/scripts` gitignored) and was run through a temporary runner outside the repository, so no secret was added to the repo.
2. **Bootstrap credentials live only in a gitignored file.** The script's one-time output (email + generated password) is written to `docs/ADMIN-CREDENTIALS.md`, which is explicitly gitignored and never staged; the password is never logged or echoed elsewhere. The password must be rotated after first login. TOTP enrollment is still required before sign-in (the AAL2 guard refuses password-only sessions).
3. **`getEnquiries()` is a staff-gated server action that delegates to the existing query.** Server actions are normally reserved for mutations (AGENTS.md §8); the owner's admin contract requires an action for the dashboard. It calls `requireStaff()` first and returns `listAdminEnquiries({})`, whose Zod row schema validates the output boundary. No public surface is added.

**Reason:** The admin panel needs a real staff identity to exercise the AAL2 guard, and the owner explicitly requested the four admin CRUD contracts plus the credentials record.

**Alternatives:** Keep the admin user uncreated until a dashboard exists (rejected: login/AAL2 cannot be verified); store credentials in `.env.local` only (rejected: the generated password is not an application variable and would be lost); duplicate the enquiry read inside the action instead of delegating (rejected: two read paths and two Zod boundaries).

**Impact:** Data only (1 `auth.users` row, 1 `admin_users` row, 1 `staff.create` audit row; no schema change). Code: `src/features/enquiries/actions.ts` (`getEnquiries`). Docs: `docs/API.md` §7/§14, `docs/TASKS.md` §7, `.gitignore` (`docs/ADMIN-CREDENTIALS.md`). No UI files touched.

**Status:** accepted.

---

## 2026-12-15 — Phase 3.2 security-risk-assessor remediation: dual-key enquiry rate limit, webhook recipient binding, verifier hardening

**Decision:** The single Phase 3.2 security-risk-assessor run (1 CRITICAL / 1 HIGH / 3 MEDIUM / 3 LOW / 6 INFO) was remediated in-session per the owner's fix threshold (CRITICAL/HIGH/MEDIUM fixed; LOW deferred to the Phase 3 final cleanup pass; no re-deploy of the assessor). Four decisions were taken:

1. **C-1 — enquiry rate limit is now dual-key.** The Phase 3.1 "single canonical key" (last 9 phone digits) meant the email address was never counted (`phone` is NOT NULL, so the `COALESCE` fallback was dead code): the same email with different phone numbers bypassed the quota entirely. `20261216040000_phase3_rate_limit_dual_key` replaces the trigger: 5 inserts per 10 minutes **per phone key AND per normalised email key**, one `pg_advisory_xact_lock` per key (hash seeds 1 and 2 keep the domains separate), + index `enquiries_email_key_created_idx`. The per-IP limiter + Turnstile deferral stands (both land in hardening), but the DB backstop no longer has the email blind spot.
2. **Webhook hardening (M-1, M-3).** IP allowlist parsing is strict canonical dotted-quad IPv4 (hex/whitespace/leading-zero forms rejected); when a Brevo payload names the recipient `email`, it must match the enquiry's visitor email or the business inbox (`site_settings.email`) — mismatches are acknowledged without a status change. Equal terminal ranks mean the first terminal event wins.
3. **`record_enquiry_event` hardening (M-2).** The RPC verifies the enquiry exists for every call (no orphan audit rows) and `enquiry.status` is removed from the allowlist — staff status changes are audited by the `audit_enquiry_status_changes` trigger only.
4. **H-1 (`scripts/create-admin.mjs` untracked because `/scripts` is gitignored) — OWNER DECIDED 2026-12-15: keep the script untracked/gitignored, run it locally only, and never `git add scripts/`.** The assessor's H-1 noted the script is absent from git history; the owner's explicit directive resolves it as an accepted local-only bootstrap tool (it stores no credentials itself; it reads `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` from the environment at runtime and prints the generated password once). Recorded in `docs/TASKS.md` §7. Run attempt on 2026-12-15 initially blocked: `.env.local` lacked both names, so `node --env-file=.env.local scripts/create-admin.mjs` exited 1 with `Missing environment: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.` — the Phase 3.4 bootstrap then succeeded by deriving `SUPABASE_URL` from `NEXT_PUBLIC_SUPABASE_URL` (see the Phase 3.4 entry above). TOTP enrollment is still required before sign-in.

**Reason:** C-1 was proven exploitable anonymously against the live DB (same email, 6 different phones → 6 accepted); the remaining findings were concrete weaknesses in the webhook and audit RPC.

**Alternatives:** Keep phone-only counting and rely on per-IP limiting now (rejected: per-IP limiter is a recorded deferral, so C-1 would remain unmitigated); require `email` match against the visitor email only (rejected: admin-notification events target the business inbox and would be dropped); send Brevo a per-message signed token (Brevo does not sign; the bearer + IP allowlist + recipient binding is the supported maximum).

**Impact:** New migration `20261216040000_phase3_rate_limit_dual_key` (applied via MCP — remote version `20261215155311`). Code: `src/app/api/brevo-webhook/route.ts`, `src/features/enquiries/schemas.ts` (dead `canonicalContactKey` helper removed). Docs: API.md §3/§9/§12, DATABASE.md §1b/§1c/§10, TASKS.md §7. LOW findings (L-1 `set_updated_at` execute, L-2 `audit_log` SELECT grant, L-3 `site_settings` policy `TO public`) deferred to the Phase 3 final cleanup migration.

**Status:** accepted (H-1 resolved by owner directive 2026-12-15: `scripts/` stays untracked and is run locally only; bootstrap run pending owner-supplied `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`).

---

## 2026-12-15 — Phase 3.2 audit remediation + recorded deviations (rate limiting, Brevo transport location, MFA AAL2)

**Decision:** The Phase 3.2 backend-auditor pass (one run, 1 CRITICAL / 5 HIGH / 13 MEDIUM / 10 LOW) was remediated in-session per the owner's fix threshold (CRITICAL/HIGH/MEDIUM fixed; LOW deferred). Three deviations from the original design are recorded as accepted for v1:

1. **Per-IP server-side rate limiting is deferred to the launch-hardening pass.** The live `check_enquiry_rate_limit()` trigger (5 enquiries per 10 minutes per canonical `contact_key` = last 9 phone digits, advisory-locked) is the accepted v1 quota. The per-IP limiter and Cloudflare Turnstile land together in hardening (AGENTS.md §8/§13). No IP addresses are stored or logged (Kenya Data Protection Act 2019 minimisation). `docs/API.md` §12 marks the per-IP row as deferred.
2. **Brevo transport lives in `src/lib/brevo.ts`** behind the provider-agnostic `sendEnquiryEmails(enquiry, settings)` signature instead of a `src/server/notifications/` interface + `src/server/email/brevo.ts` transport pair. A mechanical move into `src/server/notifications/` is queued for the next backend pass; callers only use `sendEnquiryEmails`.
3. **MFA AAL2 is enforced in application code.** `requireStaff()` and `signIn()` verify the Supabase Auth assurance level (`aal2`) and sign out password-only (AAL1) sessions; the session must also map to an active `admin_users` row. Staff provisioning (`scripts/create-admin.mjs`) requires a TOTP factor enrollment before login succeeds.

**Reason:** The audit found (among others) that relying on the public insert policy allowed direct anonymous inserts bypassing the RPC's validation/audit, that settings, product and category boundaries needed DB/action hardening, that the auth guard accepted AAL1 sessions, and that Brevo was invoked with wrong sender/reply-to wiring. The deviations above keep v1 shippable without new dependencies or infrastructure while leaving an explicit, documented path for the hardening pass.

**Alternatives:** Ship a per-IP limiter backed by a new store/service (rejected for v1: new infrastructure + IP storage privacy trade-off); add the `server-only` package (rejected: owner "no new dependencies" decision — runtime guard used instead); move Brevo into `src/server/notifications/` now (valid, deferred to keep the remediation diff bounded; the exported signature is already provider-agnostic).

**Impact:** New migration `20261216030000_phase3_audit_remediation` (direct anon INSERT on enquiries revoked; `enquiry.status` audit trigger; category DB constraints). `insert_enquiry()` is the only public write path. Audit findings/fixes and the deferred LOW list are recorded in `docs/TASKS.md` §7. Known remaining frontend handoff: root `src/app/layout.tsx` (frontend-owned) does not yet pass the settings WhatsApp number to `WhatsAppButton` — recorded as a NEEDS-FRONTEND row in `docs/TASKS.md` §6.

**Status:** accepted.

---

## 2026-12-15 — Phase 3.2 complete backend stack: no-dep auth, feature-first contracts, webhook design, RPC enquiry path

**Decision:** Phase 3.2 implements the full backend stack with six owner-confirmed choices: (1) **Auth via @supabase/ssr** (already installed) — Lucia and Arctic are NOT installed (both deprecated: Lucia March 2025, Arctic July 2026; verified against the maintainer's announcements). Sessions are Supabase Auth httpOnly cookies; Next 16.5's proxy convention replaces the deprecated `middleware.ts` (`src/proxy.ts` refreshes sessions and redirects unauthenticated `/admin/*`; `requireStaff()` in every page/action is the real gate because the edge proxy cannot query the DB). (2) **Feature-first layout** per ARCHITECTURE.md §5/§6 — `src/features/{products,categories,enquiries,settings}/{schemas,types,queries,actions}.ts`; no flat `src/actions/`; `src/types/database.ts` generated via Supabase MCP with RPC additions typed in `src/types/database-rpc.ts` (`AppDatabase`) instead of hand-editing the generated file. (3) **First admin bootstrap** via `scripts/create-admin.mjs` (Supabase Admin API createUser + admin_users mapping, random password printed once; `/scripts` gitignored — no credential material in the repo). (4) **Brevo webhooks** are not signed (verified: Brevo offers only static credentials + IP allowlisting), so the handler layers the official ingress ranges (current: 1.179.112.0/20, 172.246.240.0/20 — the task's 185.107.x ranges are outdated) + a constant-time bearer check, maps events to `enquiries.email_status` (workflow status stays new/contacted/closed per DESIGN.md §9), dedupes via status equality, and acks unknown events with 200. (5) **Enquiry insert via `insert_enquiry()` security-definer RPC**: anon has no SELECT grant on enquiries, so `insert().select()` cannot return the id; the RPC validates boundaries, forces status 'new', verifies a published product reference, runs the rate-limit trigger, writes the redacted audit row and returns the id in one transaction. (6) **Public reads cached** with `unstable_cache` tags (`products`, `categories`, `settings`) so prerendering works under cacheComponents; actions invalidate with `revalidateTag(tag, { expire: 0 })` (Next 16.5 requires the profile argument). Env is validated in `src/lib/env.ts` / `src/lib/env.server.ts` (runtime client-boundary guard replaces the uninstalled `server-only` package — no new dependencies per the owner decision).

**Reason:** The owner's task specified lucia+arctic, a key/value settings table and a flat layout, but all were superseded by the verified deprecations, the repo's approved architecture and the owner's own batch answers. The RPC insert path and the cache wrappers were both discovered during verification (a plain anon insert with RETURNING fails at the privilege layer; uncached fetches fail prerendering under cacheComponents).

**Alternatives:** Install deprecated Lucia + adapter (rejected: unmaintained, duplicates @supabase/ssr); flat `src/actions/` layout (rejected: breaks the frontend's §6 contract anchors); per-session custom CSRF tokens (rejected: Next Server Actions' built-in origin/action-ID checks + SameSite=lax cookies cover it; the central requireStaff guard adds the authorization layer); hand-editing the generated database types (rejected: AGENTS.md §8).

**Impact:** All action surfaces implemented and documented (docs/API.md §14); `submitEnquiry` is end-to-end (Zod → RPC → Brevo best-effort → redacted audit); admin login/dashboard placeholders live; frontend wiring renders real catalogue data with static fallbacks and the contact form submits for real. Verification: `pnpm build` 20/20 (product pages prerendered from real slugs), `tsc` 0, `lint` 0, MCP RLS/RPC tests green. Known open items recorded in docs/TASKS.md §7 (staff bootstrap run, email_status 'sent' gating, gallery/JSON-LD later passes, static filter placeholders, settings placeholders pending owner values).

**Status:** accepted (implemented; audits + staging pending).

---

## 2026-12-15 — Phase 3.1 schema foundation: extend Phase 1, repo-approved model

**Decision:** Phase 3.1 delivers the database foundation as append-only migrations applied via the Supabase MCP: `20261215093128_phase3_schema_extensions` (remote version `20261215093128`; local file renamed from `002_phase3_schema_extensions.sql` after the backend-auditor CRITICAL C1 — the `002_` prefix sorted before the Phase-1 migrations and broke fresh-DB provisioning), `20261215103000_phase3_audit_fixes` and `20261215130000_phase3_rate_limit_phone_fix`, plus an idempotent `supabase/seed.sql`. They extend the applied Phase-1 tables instead of recreating them (owner chose "extend" over a fresh `001_initial_schema.sql`), use only idempotent DDL (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, DO-block-guarded policies — no DROP COLUMN / ALTER TYPE), and implement the repo-approved data model: `old_price numeric(14,2)` null (struck-through former price, check `old_price > price`), a `product_images` table (`id`, `product_id`, `url`, `sort_order`, unique `(product_id, url)`) instead of a `text[]` array, a single-row `site_settings` (integer `id = 1`) with typed columns instead of key/value, enquiries keep `phone not null` + `email` null + new `interest`, and all staff writes go through `is_staff()` policies (no `admin_user_id` column). Products also gain `status` (check `draft`/`published`, default `draft` — the audit H2 fix superseded the interim `'active'` default), `availability` (checked vocabulary), `specification jsonb` (object check), `sub_category_id → categories(id)` with parent-hierarchy guards, and boundary length checks; `audit_log` + a write-audit trigger backstop ships in the same phase.

**Reason:** The remote dev project already had live Phase-1 tables, so recreation would have failed and would have violated the append-only migration rule. The task's literal shapes (numeric(10,2) NOT NULL price, `images text[]`, key/value settings, `auth.uid() = admin_user_id`) conflicted with the previously owner-approved model in `docs/DATABASE.md` and DECISIONS.md; the owner re-confirmed the repo-approved model and specified the exact column set. Idempotent SQL protects re-runs; the DO-block pattern replaces `CREATE POLICY IF NOT EXISTS`, which does not exist on the server's PostgreSQL 17.12.

**Alternatives:** Fresh `001_initial_schema.sql` with CREATE TABLE (rejected: would error against the live schema and edit the Phase-1 timeline); a destructive remote reset (rejected: loses the Phase-1 security remediation); task schema verbatim (rejected by owner in favour of the repo-approved model).

**Impact:** Live tables and RLS matrix updated (`docs/DATABASE.md` §1b, §5). Public read of `site_settings` supersedes AGENTS.md §8 for that table only — private values must live in a future staff-only `internal_settings` table. Enquiry rate limit is now a DB trigger backstop (5/10min per canonical contact key = last-9 phone digits, no IP storage); per-IP limiting stays in the server action (`docs/API.md` §12). H1 (`is_staff()` anon RPC) and M1 (`created_at` spoofing) findings fixed. The 2026-12-15 backend-auditor (one run, owner protocol) returned 1 CRITICAL / 4 HIGH / 7 MEDIUM / 12 LOW; all CRITICAL/HIGH/MEDIUM were fixed in-session via two remediation migrations (status vocabulary → draft/published, nav slug → `home`, audit_log, policy tightening, rate-limit normalisation + advisory locks, hierarchy guards, index corrections, boundary checks) and re-verified by manual MCP tests. The 2026-12-15 security-risk-assessor (one run, owner protocol) returned 0 CRITICAL / 1 HIGH / 4 MEDIUM / 6 LOW / 4 INFO; the HIGH (audit snapshot redaction) and all four MEDIUMs (canonical rate-limit key, status↔is_published consistency + status-based public reads, site_settings update-only, enquiry contact checks) were fixed in-session via `20261215140000_phase3_security_fixes` and re-verified by manual MCP tests. The combined LOW findings are documented and **deferred to the Phase 3 final cleanup pass** (`docs/TASKS.md` §7); the audit_log retention period is an owner decision before launch. The remaining open item is the pg_trgm search index, which needs owner approval for the extension.

**Status:** accepted (applied).

---

## 2026-12-11 — Phase 1 database scope: 4-table core subset applied

**Decision:** Phase 1 of the development roadmap implements a core subset of `docs/DATABASE.md`: `categories`, `products`, `enquiries` and `admin_users` only. Four owner-approved refinements: (1) categories are fully public-readable with no `is_published` column; (2) `updated_at` + a shared `set_updated_at()` trigger on every table and soft delete (`deleted_at`) on products are included from the start; (3) `admin_users.id` references `auth.users(id)`, with a `role` check (`owner`, `admin`), an `is_active` flag and a `security definer` `is_staff()` RLS helper; (4) the remaining baseline tables and columns (`product_images`, `site_settings`, `audit_log`, category `parent_id`, `offer_price`, `price_on_request`, `availability`, `status` enum, specification fields) are deferred to Phase 2 and remain design proposals in `docs/DATABASE.md`.

**Reason:** The owner's phased roadmap defines Phase 1 as schema setup for the core four tables via the Supabase MCP. Building the full seven-table baseline now would exceed that phase; deferring with explicit proposals keeps `docs/DATABASE.md` truthful about what is applied versus proposed.

**Alternatives:** Implement the full seven-table baseline in one session (rejected: bigger than the Phase-1 instruction); silently diverge from the baseline without recording it (rejected: would make the docs lie).

**Impact:** Migration `1796996240_phase1_core_schema` applied to the remote project via the Supabase MCP. In Phase 1, products use `is_published boolean` (the `status` enum and `published_at` arrive in Phase 2), and there are no sub-categories yet. RLS is enabled on all four tables with default deny; the public tier is read-only for categories/published products and insert-only for enquiries. Phase 2 must not edit this applied migration; it ships new timestamped migrations.

**Follow-up (same day, owner-approved):** the one-time security assessment verified that Supabase's platform default table privileges left `TRUNCATE` and full write privileges with `anon`/`authenticated` (RLS does not govern `TRUNCATE`). The owner approved fixing the two CRITICALs in-session; migration `1796997070_phase1_security_revoke_default_grants` revoked the defaults, re-granted the minimal matrix, and reset the `postgres`-role default ACL for schema `public`. Verified live: all non-design writes, including `TRUNCATE`, now raise `42501`; the public paths still work. The remaining HIGH/MEDIUM/LOW findings are queued in `docs/TASKS.md` Section 7.

**Status:** accepted (applied).

---

## 2026-12-11 — Documentation baseline rewritten for the furniture catalogue

**Decision:** `ARCHITECTURE.md`, `INTEGRATIONS.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/TASKS.md` and this file now describe the enquiry-led furniture catalogue, Supabase and Brevo. Stale references to a different business model are removed.

**Reason:** The repository governing documents and the design source of truth must agree before screen work starts. Contradictory docs cause agents to build the wrong data model or the wrong navigation.

**Alternatives:** Keep the old documents and patch only the headings (rejected: the body would remain misleading); delete the docs (rejected: agents need a schema/API contract).

**Impact:** No runtime code. The docs are design baselines, not claims that the backend exists. `docs/TASKS.md` tracks what is actually implemented.

**Status:** accepted.

---

## 2026-12-11 — Supabase is the only backend, auth and storage provider

**Decision:** Use Supabase PostgreSQL, Auth and Storage with Row Level Security. Do not add an ORM, a second database, a separate API server or a second media provider.

**Reason:** One managed provider covers the entire catalogue: products, categories, enquiries, staff login and product images. RLS keeps private admin data private without a custom authorization server. The project is small and enquiry-led; a second data layer adds cost and drift.

**Alternatives:** A separate ORM on top of Supabase (rejected: two schema/migration tracks and an RLS bypass risk); a separate Node API (rejected: unnecessary operational surface); a second media provider (rejected: public product images are already covered by Supabase Storage).

**Impact:** SQL migrations in `supabase/migrations/` are the only DDL path. `src/lib/supabase/` holds the clients. The service-role key is not needed for normal operations and is server-only if it ever is.

**Status:** accepted.

---

## 2026-12-11 — Brevo sends transactional email behind a provider interface

**Decision:** Send enquiry notifications and customer confirmations through the Brevo HTTP API (`POST /v3/smtp/email`) from `src/server/email/brevo.ts`. Features call a provider-agnostic interface in `src/server/notifications`. Email is sent only after the enquiry row is persisted, inside a defensive `try/catch`; a mail failure never fails the enquiry.

**Reason:** Brevo has a simple HTTP API, no SDK dependency and a free tier that fits launch volume. Keeping the interface provider-agnostic means the provider can change without touching the enquiry feature. Persist-first prevents a lost enquiry when email is down.

**Alternatives:** Supabase's built-in auth emails for enquiry mail (rejected: wrong purpose and limited templating); SMTP through a staff mailbox (rejected: no reliable SMTP on free mail plans); a second transactional email provider (rejected: Brevo is the approved choice).

**Impact:** `BREVO_API_KEY` is server-only. Two templates (`admin-enquiry`, `customer-enquiry-confirmation`) need HTML and text versions. Logs contain only correlation ids and provider status codes, never personal data or message bodies.

**Status:** accepted.

---

## 2026-12-11 — Catalogue data model: categories, products, images, enquiries, staff, settings, audit

**Decision:** Seven tables: `categories`, `products`, `product_images`, `enquiries`, `admin_users`, `site_settings` and `audit_log`. Categories are two levels maximum (top-level and sub-category). Products soft-delete; enquiries are never hard-deleted; categories with products cannot be deleted. Full columns and policies are in `docs/DATABASE.md`.

**Reason:** The brief needs a catalogue, a short enquiry path and a private admin panel, nothing more. A separate image table gives ordering and one cover per product. A single settings row keeps the footer, Contact page and WhatsApp link consistent.

**Alternatives:** Store images as a JSON array on `products` (rejected: harder to reorder, validate and clean up); a generic `content` table (rejected: over-abstraction); hard-deleting products (rejected: breaks enquiry history and audit).

**Impact:** Product + images + audit writes need one transaction/RPC. Public RLS reads only published, non-deleted products and their images.

**Status:** accepted (design); migrations not yet applied.

---

## 2026-12-11 — Prices use `numeric(14,2)` and an explicit price-on-request state

**Decision:** Store `price` and `offer_price` as `numeric(14,2)` in KES, with `price_on_request` as a boolean. When `price_on_request` is true, both prices are null and the UI shows "Price on request". An offer price must be lower than the regular price. Prices are formatted by one helper: `KSh 3,450,000`.

**Reason:** Floating-point money is unacceptable. A null price alone is ambiguous ("missing data" versus "on request"), so the boolean makes the intent explicit.

**Alternatives:** Store cents as integers (valid, but the database and admin form would need conversion everywhere); a single `price` with 0 meaning "on request" (rejected: hides a real zero and complicates sorting).

**Impact:** Database checks enforce the combinations. The product card, detail page and admin form use the same formatter and the same state rules.

**Status:** accepted (design).

---

## 2026-12-11 — Staff access is invite-only with two roles and default-deny RLS

**Decision:** Supabase Auth, invite-only, public sign-up disabled, TOTP MFA required. `admin_users` maps the auth user to `owner` or `admin` and an active flag. RLS is enabled on every table with default deny. Every server action and route handler calls `requireStaff()` or `requireOwner()` itself; middleware is only a redirect convenience.

**Reason:** The brief requires a private admin panel, not a customer portal. Two roles match the actual work (owner can manage staff/settings; admin manages catalogue and enquiries); inventing a larger role matrix would add unused complexity. RLS plus server guards avoids trusting the client.

**Alternatives:** A single shared admin password (rejected: no audit identity, no revocation); public sign-up (rejected: the admin panel is private); role checks only in the UI (rejected: bypassable).

**Impact:** The owner creates staff accounts. Deactivation is immediate. `is_staff()` and `is_owner()` are `security definer` helpers with a pinned `search_path`.

**Status:** accepted (design).

---

## 2026-12-11 — Product images live in a public Supabase Storage bucket

**Decision:** One public-read bucket, `product-images`, with staff-only writes. Paths are `products/<product-id>/<uuid>.<ext>`. Uploads go through `POST /api/admin/uploads/product-image`, which validates session, role, MIME type, size (8 MB) and file signature. The database stores paths, alt text, order and cover flag, not public URLs.

**Reason:** Product photography is intentionally public, so signed URLs add no security and make caching harder. A server-side upload endpoint keeps the storage policy simple and prevents unvalidated files from reaching the bucket. The catalogue collects no customer files, so no private bucket is needed.

**Alternatives:** Direct browser-to-bucket signed uploads (deferred: more moving parts than the catalogue needs); storing images in the repository (rejected: build size and no admin upload); a second media provider (rejected: unnecessary).

**Impact:** `next/image` must allow the Supabase Storage host in `images.remotePatterns`. Deleting a product soft-deletes the row and cleans up its objects through the server flow.

**Status:** accepted.

---

## 2026-12-11 — Framework baseline: Next.js 16.5.1, React 19.3.1, TypeScript strict

**Decision:** Keep the scaffolded Next.js 16.5.1 App Router with React 19.3.1 and TypeScript `strict`. Use Server Components by default; add `"use client"` only for interactive leaves. Use pnpm.

**Reason:** The scaffold is already installed and builds cleanly. The App Router gives nested layouts for the shared public navbar/footer and admin shell, plus Server Actions for mutations without a separate API layer.

**Alternatives:** Pages Router (rejected: older data-fetching model and no nested layouts); a different framework (rejected: no reason to restart the scaffold).

**Impact:** No major upgrades without approval. Generated Next types may require a build before `tsc --noEmit`; that is expected.

**Status:** accepted.

---

## 2026-12-11 — Tailwind v4 with `tailwind.config.ts` loaded through `@config`

**Decision:** Use Tailwind CSS 4.3.3 (CSS-first) and keep `tailwind.config.ts` as the source of colour and font-family tokens, loaded from `src/app/globals.css` with `@config "../../tailwind.config.ts"`. The exact tokens are ivory, stone, charcoal, taupe, hairline, brand-red and whatsapp.

**Reason:** Tailwind v4 reads configuration from CSS by default. The owner asked for `tailwind.config.ts`; `@config` keeps that file real and effective without downgrading Tailwind.

**Alternatives:** Drop the config and define everything in `@theme` (valid v4, but contradicts the requested file); downgrade to Tailwind v3 (rejected: unnecessary).

**Impact:** `package.json` uses `"type": "module"` so the TypeScript config loads without a module-type warning. Components use token utilities (`bg-ivory`, `text-charcoal`, `border-hairline`, `text-brand-red`), never arbitrary hex values.

**Status:** accepted.

---

## 2026-12-11 — Fonts load through `next/font/google`

**Decision:** Load Cormorant Garamond (300, 400, 500) for headings and Inter (400, 500) for body/UI through `next/font/google`, exposing `--font-heading` and `--font-body`. Apply them to `body` and `h1`–`h6` in `globals.css`.

**Reason:** `next/font` self-hosts the files, removes a render-blocking CSS `@import`, and avoids layout shift. It is the supported font pipeline for the installed Next.js version and satisfies the AGENTS.md rule.

**Alternatives:** CSS `@import` from Google Fonts (rejected: extra request and layout shift); locally hosted files (valid, but no need while `next/font` works).

**Impact:** No other fonts. Headings use the serif; body, UI, prices and labels use Inter. The base rule is in `src/app/globals.css`.

**Status:** accepted.

---

## 2026-12-11 — UI primitives: shadcn/ui, Lucide and Framer Motion only

**Decision:** Use shadcn/ui primitives (Button, Input, Select, Dialog, Sheet, Table, Tabs, Accordion, Toast, Checkbox, Switch, Textarea) themed with the project tokens. Icons are Lucide at 1.5px stroke. Motion is Framer Motion, limited to the fades, hover zooms and gallery transitions in DESIGN.md Section 6, with `prefers-reduced-motion` respected.

**Reason:** One accessible primitive library and one icon family keep the interface consistent with DESIGN.md. Framer Motion is already installed and covers the restrained motion spec.

**Alternatives:** A second UI kit (rejected: conflicting styles and bundle weight); CSS-only motion (possible, but the approved stack already includes Framer Motion); a second icon family (rejected: DESIGN.md requires one).

**Impact:** shadcn components are generated into `src/components/ui/` and edited only for tokens and accessibility, not restyled per screen. No gradients, no heavy shadows, no `!important`.

**Status:** accepted.

---

## 2026-12-11 — Screen order and one-screen-at-a-time workflow

**Decision:** Build the 13 screens in the order in `DESIGN.md` Section 11 and `README.md`: Home, Collections, Product Detail, About, Contact, Enquiry Confirmation, then admin Login, Dashboard, Products List, Add/Edit Product, Categories, Enquiries, Settings. Build the shared public header/footer and admin shell before the screens. Do not generate a second screen until the owner says `next` or gives feedback.

**Reason:** The owner's design workflow requires review after each screen. Shared layout first prevents the navbar/footer from being rebuilt or drifting between pages.

**Alternatives:** Build all screens in one pass (rejected: unreviewable and likely to drift); build admin first (rejected: public catalogue is the priority and informs the data contracts).

**Impact:** `docs/TASKS.md` mirrors this order. Screen work uses typed mocks until the backend contract lands.

**Status:** accepted.

---

## 2026-12-11 — Enquiry-led only: no commerce or accounts

**Decision:** The site has no cart, checkout, payment gateway or customer account. Visitors enquire by form or WhatsApp. Pricing is display-only.

**Reason:** The brief defines a catalogue and enquiry platform. Adding commerce would require payment, tax, order and refund logic that the business has not specified, and would contradict DESIGN.md.

**Alternatives:** Add a cart for future online sales (rejected: out of scope and would change the data model); customer accounts for saved pieces (rejected: not requested).

**Impact:** No payment provider, order table, customer table or auth flow for visitors. The enquiry form is the only anonymous write. This boundary is repeated in AGENTS.md and the owner's privacy notice.

**Status:** accepted.

---

## 2026-12-11 — Environment variables: names only, five required for v1

**Decision:** `.env.example` lists `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `BREVO_API_KEY` and `NEXT_PUBLIC_APP_URL`, with placeholders and no real values. `.gitignore` keeps `.env*` ignored but opts `.env.example` back in. Runtime reads go only through `src/lib/env.ts` and are validated with Zod.

**Reason:** Secrets must never be committed, while new developers need a complete checklist. A single validated env module prevents scattered `process.env` reads and fails fast on missing values.

**Alternatives:** Commit a `.env.local` template (rejected: risks accidental secrets); read `process.env` directly in features (rejected: no validation, easy to leak into client code).

**Impact:** `NEXT_PUBLIC_*` values are public by definition. `BREVO_API_KEY` is server-only. Optional Turnstile keys are added to `.env.example` only when Turnstile is enabled.

**Status:** accepted.

---

## 2026-12-11 — Logo path and header sizing are fixed

**Decision:** Use only `public/brand/foshan_logo_mark_transparent.png` (the circular FOSHAN mark). Header logo height is 48–56px on desktop and 40px on mobile, width auto, on a light surface (ivory or stone). The logo links to `/` on every public and admin screen. Never place it on charcoal or photography.

**Reason:** The mark is deep red and loses contrast on dark surfaces. Fixed height and a light surface keep the header stable and the logo legible. The design source forbids the long wordmark and any redraw.

**Alternatives:** Use the full wordmark (rejected: DESIGN.md permits only the circle mark); place the logo on the dark hero (rejected: contrast and legibility).

**Impact:** The old misnamed file is removed. The header, footer and admin shell all reference the same path. Header QA at 360, 390, 768, 1024, 1280 and 1440 is required before a header change is reported done.

**Status:** accepted.

---

## 2026-12-11 — Turnstile is optional hardening, not a launch dependency

**Decision:** The enquiry form is protected by server-side Zod validation, a honeypot and rate limiting. Cloudflare Turnstile may be added during hardening; when enabled, its site and secret keys are added to `.env.example` and `src/lib/env.ts`, and the token is verified server-side.

**Reason:** The form is the only anonymous write and needs protection, but the minimal v1 should not block on a Cloudflare account. Rate limiting plus a honeypot covers launch; Turnstile adds a stronger bot check when available.

**Alternatives:** Require Turnstile from day one (rejected: extra setup before the form is built); no protection (rejected: spam and abuse).

**Impact:** No Turnstile keys are required in v1. The action must branch cleanly when the keys are absent. This decision is revisited before launch.

**Status:** proposed.
