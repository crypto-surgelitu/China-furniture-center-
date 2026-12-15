# docs/DECISIONS.md: Architecture and configuration decision records

Shared file (AGENTS.md Section 14). Each entry records a decision, its reason, the alternatives considered and the impact. One entry per decision, newest first.

Status values: **accepted** (implemented or approved), **proposed** (owner decision needed).

Earlier scaffold decisions that no longer apply have been removed. This file starts from the furniture catalogue baseline.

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
