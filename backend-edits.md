# backend-edits.md — Backend session log

> Root-level session log written by the backend agent (owner-directed, Phase 1 of the development roadmap). The shared progress board remains `docs/TASKS.md`; this file documents what THIS session did in detail.

**Session date:** 2026-12-11
**Phase:** 1 — Supabase database schema setup
**Supabase project:** `ziobssulmugrallddltdb` (remote, via Supabase MCP configured in `opencode.json`)
**Status of this work:** schema applied and verified; files staged only (no commit, no push, per owner instruction).

---

## 1. What was done

Created the Phase-1 core schema on the remote Supabase project using `tools.supabase.apply_migration` (DDL path required by the MCP guidance), and stored the identical SQL as a timestamped migration file in the repository.

- Remote migration name: `1796996240_phase1_core_schema` (remote recorded version `20261211134011`)
- Repository file: `supabase/migrations/1796996240_phase1_core_schema.sql`

After the one-time security assessment, the owner approved fixing the two CRITICAL findings in this session (no fix-and-recheck loop — one remediation migration + self-verification):

- Remote migration name: `1796997070_phase1_security_revoke_default_grants` (remote recorded version `20261211135213`)
- Repository file: `supabase/migrations/1796997070_phase1_security_revoke_default_grants.sql`

Owner-approved scoping decisions (via batched questions; recorded in `docs/DECISIONS.md` 2026-12-11 entry):

1. **Categories are fully public-readable** — no `is_published` column in Phase 1.
2. **Conformance columns included now** — `updated_at` on all tables with one shared `set_updated_at()` trigger; `deleted_at` soft delete on products.
3. **`admin_users.id` references `auth.users(id)`** — `on delete cascade`, unique lowercase-able email (plain `text unique` for now), `role` check (`owner`, `admin`), `is_active` flag, plus the `is_staff()` RLS helper.
4. **Scope = 4-table Phase-1 subset of `docs/DATABASE.md`** — `product_images`, `site_settings`, `audit_log`, sub-categories (`parent_id`), `offer_price`, `price_on_request`, `availability`, `status` enum and specification fields are Phase-2 proposals (documented in `docs/DATABASE.md` §1a).

## 2. Tables created

### `public.categories` (0 rows)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `name` | `text` | not null |
| `slug` | `text` | not null, unique |
| `description` | `text` | null |
| `image_url` | `text` | null |
| `created_at`, `updated_at` | `timestamptz` | not null, default `now()`; `updated_at` maintained by trigger |

### `public.products` (0 rows)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `category_id` | `uuid` | not null, `references categories(id) on delete restrict` |
| `name` | `text` | not null |
| `slug` | `text` | unique among non-deleted (partial unique index `products_slug_key`) |
| `description` | `text` | null |
| `price` | `numeric(14,2)` | null = price-on-request; check `price is null or price >= 0` (never float, AGENTS.md §8) |
| `image_url` | `text` | null |
| `is_featured` | `boolean` | not null, default `false` |
| `is_published` | `boolean` | not null, default `false` (draft-first) |
| `deleted_at` | `timestamptz` | null; soft delete |
| `created_at`, `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: `products_category_id_idx` (category_id), `products_published_featured_idx` (is_published, is_featured) partial where not deleted, `products_deleted_at_idx`.

### `public.enquiries` (0 rows)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `product_id` | `uuid` | null, `references products(id) on delete set null` |
| `name` | `text` | not null |
| `email` | `text` | null |
| `phone` | `text` | not null |
| `message` | `text` | not null |
| `status` | `text` | not null, default `'new'`, check in (`new`, `contacted`, `closed`) |
| `created_at`, `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: `enquiries_status_created_idx` (status, created_at desc), `enquiries_product_id_idx`, `enquiries_created_at_idx`.

### `public.admin_users` (0 rows)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | PK, `references auth.users(id) on delete cascade` |
| `email` | `text` | not null, unique |
| `role` | `text` | not null, default `'admin'`, check in (`owner`, `admin`) |
| `is_active` | `boolean` | not null, default `true` |
| `created_at`, `updated_at` | `timestamptz` | not null, default `now()` |

Index: `admin_users_role_idx`. No password/session columns — credentials live in `auth.users`.

## 3. Functions and triggers

- `public.set_updated_at()` — `plpgsql` trigger function; fires before update on all four tables.
- `public.is_staff()` — `language sql`, `stable`, `security definer`, `set search_path = public`; returns true when an active `admin_users` row exists for `auth.uid()`. Placed after the table because SQL-language bodies are validated at creation (this was the first apply error; fixed by reordering, re-applied cleanly).

## 4. RLS policies applied (all four tables: RLS enabled, default deny)

| Policy | Table | Command | Roles | Rule |
|---|---|---|---|---|
| `categories_public_read` | categories | select | anon, authenticated | `using (true)` — fully public per owner decision |
| `products_public_read` | products | select | anon, authenticated | `using (is_published and deleted_at is null)` |
| `enquiries_public_insert` | enquiries | insert | anon, authenticated | `with check (status = 'new')` |
| `enquiries_staff_select` | enquiries | select | authenticated | `using (public.is_staff())` |
| `enquiries_staff_update` | enquiries | update | authenticated | `using (public.is_staff())` + `with check (public.is_staff())` |
| `admin_users_staff_select` | admin_users | select | authenticated | `using (public.is_staff())` |

No policies exist for any other operation — writes to products/categories and admin management are Phase-2 work. Grants: `select` on categories/products to anon+authenticated; `insert` on enquiries to anon+authenticated; `select`,`update` on enquiries to authenticated; `select` on admin_users to authenticated. (The platform's default table grants are broader at the privilege level; RLS remains the enforced boundary — see security assessment.)

## 5. Verification (real outputs, this session)

- Applied via MCP: `{"success":true}`.
- Remote migration list: version `20261211134011`, name `1796996240_phase1_core_schema`.
- `list_tables` (verbose): all 4 tables, RLS enabled, correct columns/defaults, PKs and FKs confirmed (including `admin_users.id → auth.users.id`).
- Metadata query: RLS enabled on all four tables; 6 policies present; triggers `set_updated_at_categories/products/enquiries/admin_users` present.
- Functional RLS smoke test (role impersonation inside a transaction, then rollback):
  - `anon_categories_visible` = 1; `anon_published_products_visible` = 1; `anon_draft_products_hidden` = 0; `anon_enquiries_select_hidden` = 0; `anon_admin_users_hidden` = 0; `postgres_enquiries_total_after_anon_insert` = 2 (anon insert succeeded); `authenticated_no_staff_row_enquiries_hidden` = 0; `authenticated_no_staff_row_admin_users_hidden` = 0.
  - Anon insert with `status='closed'` → `ERROR 42501: new row violates row-level security policy` (the `with check` works).
  - Explicit `rollback` left all four tables at 0 rows (no test fixtures persisted).
- App checks (`pnpm lint`/`typecheck`/`test`/`build`): not run — this session touched no `src/` code; `tests`/`typecheck` scripts do not exist in `package.json` yet. Schema verification happened at SQL level as shown above.
- SQL/RLS pgTAP test suite (`supabase/tests/`): pending a local Supabase CLI environment; noted as next-session work, not silently claimed.

## 6. Security assessment (one-time, owner-directed)

Deployed the `security-risk-assessor` exactly once (2026-12-11) on the applied schema + RLS. The fixes below were applied **by owner approval after the report** — there was no fix-and-recheck loop with the assessor. The assessor's probes were reverted — post-assessment verification showed all four tables at 0 rows, all 6 policies intact, and only `is_staff()`, `set_updated_at()` (+ Supabase's platform `rls_auto_enable` event trigger, a known false positive) in `public`.

**Overall verdict:** RLS row-filtering worked; the privilege layer was the problem — Supabase's platform default table privileges (`anon`/`authenticated`) were never revoked, and `TRUNCATE` is not governed by RLS at all.

### CRITICAL — FIXED this session (owner-approved)

- **C1 — Anonymous / non-staff `TRUNCATE` of every table (verified by the assessor).** Fixed by migration `1796997070_phase1_security_revoke_default_grants`: `revoke all` from `anon`/`authenticated` on all four tables + minimal re-grants + `alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated`. **Post-fix verification (this session):** `has_table_privilege(...,'TRUNCATE') = false` for both roles on all four tables; live `truncate public.enquiries` as `anon` → `42501 permission denied`. The exact attack the assessor demonstrated is now closed.
- **C2 — Full `INSERT/UPDATE/DELETE` privileges on all four tables.** Fixed by the same migration. Post-fix matrix: anon can only `select` categories/products and `insert` enquiries; authenticated additionally `select`/`update` enquiries and `select` admin_users; everything else denied. Live: anon `select enquiries` → `42501`; anon `select admin_users` → `42501`; anon `insert admin_users` → `42501`; anon `update products` → `42501`; all legitimate paths (anon brochure reads, anon enquiry insert) re-verified working. Also confirmed the default ACL for schema `public` under role `postgres` no longer grants anon/authenticated on future tables. Caveat recorded in the migration: the MCP connection cannot alter `supabase_admin`'s default ACLs (`42501`), so every future migration must begin with its own explicit `revoke all ... from anon, authenticated` after creating tables.

### HIGH — deferred to next session (owner: scope limited to CRITICALs)

- **H1 — `is_staff()` executable by `anon`/`authenticated` via PostgREST RPC.** `SECURITY DEFINER` in the API-exposed `public` schema. Returns only a boolean today (anon gets `false`), but dangerous if the body ever returns more. Fix: `revoke execute on function public.is_staff() from public, anon, authenticated;` (RLS can still evaluate it internally).
- **H2 — Staff provisioning ordering.** `admin_users.id → auth.users` + `is_staff()` mean the admin row must exist **before** first login or every staff read silently returns nothing ("empty admin panel" misdiagnosis). Next session: idempotent provisioning path + staff-only diagnostic RPC. **Owner action (project config, not verifiable via MCP/SQL): confirm in the Supabase Dashboard that public sign-up is DISABLED and TOTP MFA is ENFORCED.**

### MEDIUM — deferred

- **M1 — Anon `created_at` spoofing on enquiries (verified with a 2000-01-01 row).** Fix: `with check (status = 'new' and created_at = now())` or column-level insert grants.
- **M2 — No DB-layer rate limiting on the anonymous insert surface** (1 MB message accepted; unlimited inserts). Trigger-based quota + server-side rate limiting/Turnstile when the enquiry action ships. **Owner: confirm Turnstile/Cloudflare for production.**
- **M3 — No length/shape constraints on free-text columns** (`name = ''` and 1 MB messages accepted). Add checks per `docs/DATABASE.md` §3.4 limits; Zod server-side is no substitute because the public anon key reaches PostgREST directly.
- **M4 — `set_updated_at()` has a mutable `search_path`** (linter `function_search_path_mutable`; low risk while INVOKER). Fix: `alter function public.set_updated_at() set search_path = pg_catalog;`

### LOW — deferred

- **L1** `admin_users_staff_select` exposes all staff rows to every staff member — tighten to own-row + owner-scoped policy (Phase 2 with `is_owner()`).
- **L2** Staff enquiry `update` has `with check` on the actor, not the columns — restrict to `status` (column-level update grant) so staff cannot rewrite PII.
- **L3** Products/categories have no staff write policies yet (default deny doing its job, but the admin panel cannot write until Phase 2; when added, they need `WITH CHECK` and soft-delete-only semantics).
- **L4** `enquiries.product_id` accepts a draft product reference (FK only) — trigger to require published/non-deleted, or document.

### No issue found

No secret leaks in the migration/repo; no dynamic SQL/injection surface; no auth bypass/IDOR; RLS default-deny coverage verified on all four tables; FK behaviours, indexes and the partial product-slug index all correct. Storage bucket does not exist yet — when Phase 2 creates `product-images`, its default `anon`/`authenticated` grants must be revoked the same way (TASKS B4).

### Remediation ownership summary

Applied this session: C1 + C2 (`1796997070_phase1_security_revoke_default_grants`) + full live re-verification. Deferred (in-scope, next session): H1, H2 (backend half), M1–M4, L1–L4, pgTAP test-file suite, `force row level security` consideration. Owner/project-config: Supabase Auth sign-up disabled + TOTP MFA check (H2), Turnstile decision (M2). A note about docs staleness (assessor read pre-edit state) is already resolved by this session's `docs/DATABASE.md` §1a/§10 updates.

## 7. Sub-agent deployment this session

- `backend-auditor`: **not deployed** (owner directive — token budget).
- `security-risk-assessor`: deployed exactly once on the completed schema + RLS; report accepted and documented; no fix loop.

## 8. Issues and next steps (for the next backend session)

1. **First task — the deferred security hardening** (all in-scope, skipped today only because the owner scoped the post-assessment fix to the two CRITICALs): H1 `revoke execute on is_staff()` from `public, anon, authenticated`; H2 idempotent staff provisioning + staff-only diagnostic RPC; M1 `created_at` guard (`with check (status='new' and created_at=now())` or column-level insert grants); M2 trigger-based insert quota; M3 length/shape `check` constraints per `docs/DATABASE.md` §3.4; M4 `set search_path = pg_catalog` on `set_updated_at()`; L1 own-row + owner-scoped admin_users policies; L2 restrict staff enquiry update to `status`; L4 draft-product reference guard. Consider `alter table ... force row level security` on all four tables.
2. **pgTAP test files** in `supabase/tests/` asserting the Phase-1 matrix — including `has_table_privilege('anon','public.enquiries','TRUNCATE') = false`, the revoke of the other write privileges, and each policy row — runnable once the local Supabase CLI/stack exists.
3. **Every future migration must start with an explicit `revoke all ... from anon, authenticated`** for its new tables: the MCP connection cannot alter `supabase_admin`'s default ACLs, so dashboard-created tables will otherwise inherit the broad platform grants again (recorded in the revoke migration's comments).
4. **Phase-2 migrations** (append-only, never edit Phase-1 files): `product_images` + storage bucket `product-images` with staff-only write policies (revoke default storage grants the same way — TASKS B4); `site_settings`; `audit_log`; category `parent_id` two-level support; products: `short_description`, `offer_price`, `currency_code`, `price_on_request`, `availability`, `status` enum (migrate `is_published`), `published_at`, specification fields; staff write policies with `WITH CHECK`.
5. **Staff bootstrap process**: create the first owner in Supabase Auth (invite-only, TOTP MFA required per AGENTS.md §8) **before first login**, then insert the `admin_users` row (H2 ordering).
6. **Owner manual check**: Supabase Dashboard → Authentication: public sign-up disabled, TOTP MFA enforced (not verifiable via MCP/SQL).
7. **Seed data** (`supabase/seed.sql`): three launch categories + clearly fake sample products, local only.
8. **`src/types/database.ts`** regeneration via `supabase gen types typescript` once Phase-1 + Phase-2 schemas are settled — before any `src/` backend code lands.

## 9. Git staging

Staged only (owner instruction: DO NOT commit or push): `supabase/migrations/1796996240_phase1_core_schema.sql`, `supabase/migrations/1796997070_phase1_security_revoke_default_grants.sql`, `docs/DATABASE.md`, `docs/DECISIONS.md`, `docs/TASKS.md`, `backend-edits.md`. No `src/` files touched this session. A pre-existing staged change to `src/config/site.ts` (frontend-owned) was observed and left untouched.
