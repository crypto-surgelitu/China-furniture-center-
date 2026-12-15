# docs/DATABASE.md: China Furniture Center data model and access rules

Owner: backend agent (AGENTS.md Section 14). This is the schema contract for the catalogue and enquiry platform.

Status: **Phase 1 applied on 2026-12-11; Phase 3.1 applied on 2026-12-15.** The migrations in Section 10 created the live tables (Section 1a/1b). The remaining sections in this document are the design baseline — proposals refined where Phase 3.1 delivered a subset; nothing beyond Sections 1a and 1b is described as live.

---

## 1a. Phase 1 applied state (2026-12-11)

Applied migrations: `1796996240_phase1_core_schema` (remote version `20261211134011`) and `1796997070_phase1_security_revoke_default_grants` (remote version `20261211135213`). See `docs/DECISIONS.md` for the scoping decisions.

Live tables:

| Table | Phase-1 columns beyond id/timestamps |
|---|---|
| `categories` | `name`, `slug` (unique), `description`, `image_url` |
| `products` | `category_id` (FK restrict), `name`, `slug` (unique among non-deleted), `description`, `price numeric(14,2)` null, `image_url`, `is_featured`, `is_published`, `deleted_at` |
| `enquiries` | `product_id` (FK set null), `name`, `email` (null), `phone`, `message`, `status` check (`new`, `contacted`, `closed`) |
| `admin_users` | `id` → `auth.users` (cascade), `email` (unique), `role` check (`owner`, `admin`), `is_active` |

Live functions/triggers: `set_updated_at()` trigger on all four tables; `security definer` stable `is_staff()` helper with pinned `search_path`.

Security assessment follow-up (2026-12-11): the CRITICAL privilege-layer findings are **fixed** by migration `1796997070_phase1_security_revoke_default_grants` — platform default table privileges revoked from `anon`/`authenticated`, minimal re-grants applied (`select` categories/products; anonymous `insert` enquiries; staff `select`/`update` enquiries; staff `select` admin_users), default ACL reset for future tables created by the `postgres` role. Verified live: `TRUNCATE` and every non-design write now raise `42501` for the API roles. Remaining deferred hardening (H1/H2/M1–M4/L1–L4) is queued in `docs/TASKS.md` Section 7. Caveat: default ACLs of `supabase_admin` could not be altered from the MCP connection — every future migration must start with its own explicit `revoke all ... from anon, authenticated` for new tables.

### 1b. Phase 3.1 applied state (2026-12-15)

Applied migrations (owner directives recorded in `docs/DECISIONS.md`, 2026-12-15): `20261215093128_phase3_schema_extensions` (remote version `20261215093128`; local file renamed from `002_phase3_schema_extensions.sql` after the backend-auditor CRITICAL — the `002_` prefix sorted before the Phase-1 migrations), `20261215103000_phase3_audit_fixes` (remote version `20261215123654`), `20261215130000_phase3_rate_limit_phone_fix` (remote version `20261215123931`), `20261215140000_phase3_security_fixes` (remote version `20261215125538`). Seed executed from `supabase/seed.sql` the same day. Changes:

- `categories` + `sort_order integer not null default 0 check (sort_order >= 0)`; + `parent_id` → `categories(id) on delete restrict` (two levels max, enforced by `prevent_category_cycle()`); indexes `categories_sort_order_idx`, `categories_parent_id_idx`.
- `products` + `old_price numeric(14,2)` null (struck-through former price; check `old_price > price` when both present), `status text not null default 'draft'` check (`draft`, `published`) — backfilled from `is_published` and pinned by `check ((status = 'published') = is_published)`, `availability text` check (null or `in_stock`/`made_to_order`/`out_of_stock`), `specification jsonb` (object-type check), `sub_category_id` → `categories(id) on delete restrict` with `validate_product_subcategory()` guard; boundary length checks (name ≤200, description ≤10000, availability ≤60); check `deleted_at is null or is_published = false`. The public read policies key on `status = 'published' and deleted_at is null` (docs/DATABASE.md §3.2/§5); `is_published` is retained (no column dropped — owner constraint) and kept equal to `status` by the consistency check.
- `product_images` (new): `id`, `product_id` → `products(id) on delete cascade`, `url` (1–500 trimmed), `sort_order`; unique `(product_id, url)`; index `(product_id, sort_order)`. RLS: public select for published/non-deleted products, staff all.
- `enquiries` + `interest text`; boundary checks (name 1–120, message 1–3000, interest ≤200); normalised-contact composite/expression indexes for the rate-limit window.
- `site_settings` (new): single row, integer `id = 1` (check), typed columns `address`, `phone`, `email`, `hours`, `whatsapp`, `created_at`, `updated_at` + trigger; length checks per column. RLS: public select ("Public can read site settings"); staff **update only** ("Staff can modify site settings", `for update to authenticated using/with check (is_staff())`); authenticated has **no INSERT/DELETE grants** — the single row is update-only. Public read of this table supersedes AGENTS.md §8 for this table only (owner decision — `docs/TASKS.md` §7); private values belong in a future staff-only `internal_settings` table.
- `audit_log` (new): DATABASE.md §3.7 shape (`actor_id` → `admin_users(id)` set null, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`, timestamps) + redacting `audit_table_change()` AFTER-trigger backstop on `categories`, `products`, `site_settings` (enquiries excluded — PII minimisation). **Redaction (security H1):** site_settings snapshots store only the changed column NAMES, never values; product/category snapshots exclude `description` and `specification`. RLS: staff select only. Grants: authenticated select only.
- Enquiry rate limit: `check_enquiry_rate_limit()` trigger — 5 inserts per 10 minutes per canonical contact key (`enquiries.contact_key` generated column = last 9 phone digits, so `+254`/leading-0 variants unify), one `pg_advisory_xact_lock` on exactly that key (lock key ≡ count predicate), rejects contacts normalising to <7 digits (`P0001` "A valid phone number is required."), raises the friendly message "Too many enquiries. Please wait 10 minutes or contact us directly." on the 6th; forces `created_at := now()` (fixes the M1 spoofing finding). Enquiries contact checks: `email` null or 3–254 trimmed with format regex; `phone` trimmed 7–30.
- Staff write policies (via `is_staff()`): categories insert/update/delete; products insert/update (no delete — soft delete only); product_images all; site_settings all (minus DELETE grant). Products staff select includes drafts.
- `is_staff()` EXECUTE revoked from `public`/`anon`, re-granted to `authenticated` (H1 fix — policy expressions run with the caller's privileges).

Phase-1 migrations are never edited; all Phase 3.1 migrations are append-only. RLS verification matrix and test outputs: `docs/TASKS.md` §7.

Phase-2 proposals (not yet applied): `categories.parent_id` (sub-categories), `products.subcategory_id`, `short_description`, `offer_price`, `currency_code`, `price_on_request`, `availability`, `status` enum (Phase 1 uses `is_published boolean`; a Phase-2 migration will map or add the enum), `published_at`, specification fields, `product_images`, `site_settings`, `audit_log`, storage bucket and its policies. Phase-2 migrations are new appended files; the Phase-1 migration is never edited.

---

## 1. Principles

- PostgreSQL through Supabase. Every table has RLS enabled and default deny.
- Primary keys are `uuid` with `gen_random_uuid()`. Every table has `created_at` and `updated_at` (`timestamptz`, UTC); `updated_at` is maintained by one trigger function.
- Foreign keys declare an explicit `on delete` behaviour. Every foreign key and every filter/sort column has an index.
- Money is `numeric(14,2)`, never floating point. Prices are in Kenyan shillings (`KES`) and displayed as `KSh`.
- Products are **soft-deleted** so enquiries and audit history keep a valid reference. Categories may be deleted only when they have no children and no products; enquiries are never hard-deleted.
- Sensitive changes are written to `audit_log` in the same transaction as the change.
- Public visitors read only published products and categories, read public site settings, and insert an enquiry. Everything else is staff-only.

---

## 2. Relationships

```
categories (parent_id -> categories.id)
    │ 1
    │
    *
products ──< product_images
    │ 1
    │
    *
enquiries  (product_id nullable, ON DELETE SET NULL)

admin_users ──< audit_log
site_settings (single row)
```

- A product belongs to one top-level category and optionally one sub-category. Both are rows in `categories`; the app validates that the sub-category belongs to the selected top-level category.
- An enquiry may reference a product (product-detail enquiry) or no product (general contact enquiry). Deleting a product soft-deletes it and keeps the enquiry readable.
- Site settings is a single row so the public footer and Contact page read one source of truth.

---

## 3. Tables

### 3.1 `categories`

Top-level categories and their sub-categories. The three launch categories are Home Furniture, Office Furniture and Outdoor & More.

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, default `gen_random_uuid()` |
| `parent_id` | `uuid` | null; references `categories(id) on delete restrict` |
| `name` | `text` | not null, 1–80 chars |
| `slug` | `text` | not null, unique, lower-case kebab-case |
| `description` | `text` | null, max 500 chars |
| `sort_order` | `integer` | not null, default 0, `>= 0` |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: `categories_parent_id_idx (parent_id)`, `categories_sort_order_idx (sort_order)`, unique `categories_slug_key (slug)`.

Rules:

- A category with children or products cannot be deleted (FK `restrict`); the admin must move or remove those first.
- `parent_id` may point only to a top-level category (enforced by a trigger; two levels maximum).
- Renaming changes `name`, not `slug`, unless the owner explicitly changes the public URL. Slug changes are confirmed in the admin UI.

RLS:

- `anon`, `authenticated`: `select` all categories (the public filter row needs them).
- Staff (`is_staff()`): `insert`, `update`, `delete`.
- No other access.

### 3.2 `products`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, default `gen_random_uuid()` |
| `category_id` | `uuid` | not null, references `categories(id) on delete restrict` |
| `subcategory_id` | `uuid` | null, references `categories(id) on delete restrict` |
| `name` | `text` | not null, 1–160 chars |
| `slug` | `text` | not null, lower-case kebab-case |
| `short_description` | `text` | not null, max 280 chars |
| `description` | `text` | not null, max 10,000 chars |
| `price` | `numeric(14,2)` | null, `>= 0` |
| `offer_price` | `numeric(14,2)` | null, `> 0` and `< price` when both exist |
| `currency_code` | `char(3)` | not null, default `'KES'`, check `= 'KES'` |
| `price_on_request` | `boolean` | not null, default `false` |
| `availability` | `text` | not null, check in (`in_stock`, `made_to_order`, `out_of_stock`) |
| `featured` | `boolean` | not null, default `false` |
| `status` | `text` | not null, default `'draft'`, check in (`draft`, `published`) |
| `dimensions` | `text` | null, max 200 chars |
| `material` | `text` | null, max 200 chars |
| `colour` | `text` | null, max 120 chars |
| `seating_capacity` | `text` | null, max 80 chars |
| `finish` | `text` | null, max 120 chars |
| `published_at` | `timestamptz` | null |
| `deleted_at` | `timestamptz` | null |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Checks:

```sql
check (
  (price_on_request and price is null and offer_price is null)
  or (not price_on_request and price is not null)
)
check (price is null or price >= 0)
check (offer_price is null or (price is not null and offer_price > 0 and offer_price < price))
check (deleted_at is null or status = 'draft')
```

Indexes:

- `products_category_id_idx (category_id)`
- `products_subcategory_id_idx (subcategory_id)`
- `products_status_deleted_idx (status, deleted_at)`
- `products_featured_idx (featured) where deleted_at is null`
- `products_created_at_idx (created_at desc)`
- `products_price_idx (price)`
- unique partial `products_slug_key (slug) where deleted_at is null`
- `products_search_idx` on `to_tsvector('simple', name || ' ' || short_description)` for catalogue search

Rules:

- `status = 'published'` requires at least one product image and a non-null `published_at`; enforce in the publish action/RPC, not only in the UI.
- A published product must not be deleted directly; it is unpublished first, then soft-deleted. Both actions are audited.
- A product with linked enquiries soft-deletes; enquiries keep `product_id` because the FK is `set null` only on a hard delete, which the app never performs.
- `price_on_request` hides both `price` and `offer_price`; the public UI shows "Price on request".

RLS:

- `anon`, `authenticated`: `select` where `status = 'published' and deleted_at is null`.
- Staff: `select`, `insert`, `update` all rows (including drafts).
- Staff: soft delete via `update deleted_at`, never a hard `delete`; the `delete` policy is denied.
- No anonymous insert/update/delete.

### 3.3 `product_images`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, default `gen_random_uuid()` |
| `product_id` | `uuid` | not null, references `products(id) on delete cascade` |
| `storage_path` | `text` | not null, unique; path inside the `product-images` bucket |
| `alt_text` | `text` | not null, 1–200 chars |
| `sort_order` | `integer` | not null, default 0, `>= 0` |
| `is_cover` | `boolean` | not null, default `false` |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: `product_images_product_id_idx (product_id, sort_order)`, unique partial `product_images_one_cover_idx (product_id) where is_cover`.

Rules:

- One cover per product; the first image is the cover when the admin has not chosen one.
- Reordering updates `sort_order` in one transaction.
- Image files live in Supabase Storage; the database stores paths and alt text, not public URLs.

RLS:

- `anon`, `authenticated`: `select` images whose product is published and not soft-deleted.
- Staff: all operations.
- No anonymous writes.

### 3.4 `enquiries`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, default `gen_random_uuid()` |
| `product_id` | `uuid` | null, references `products(id) on delete set null` |
| `name` | `text` | not null, 1–120 chars |
| `phone` | `text` | not null, 7–30 chars |
| `email` | `text` | null, max 254 chars, valid email shape checked in Zod |
| `message` | `text` | not null, 1–3000 chars |
| `status` | `text` | not null, default `'new'`, check in (`new`, `contacted`, `closed`) |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: `enquiries_status_created_idx (status, created_at desc)`, `enquiries_product_id_idx (product_id)`, `enquiries_created_at_idx (created_at desc)`.

Rules:

- Insert is allowed only through the validated server action; there is no anonymous `select`.
- Status moves New → Contacted → Closed. Closed enquiries can be reopened by staff with an audit note.
- Enquiries are never hard-deleted. A data-erasure request is handled by the documented owner process after the legal retention check; it is not a UI delete button.
- Do not store IP addresses, user agents or raw request headers.

RLS:

- `anon`, `authenticated`: `insert` only, with a `with check` that the row is `status = 'new'` and the required fields are present.
- Staff: `select` and `update`.
- No anonymous `select`, `update` or `delete`.
- Staff `delete` denied.

### 3.5 `admin_users`

Maps Supabase Auth users to staff records. Credentials and sessions live in `auth.users`; this table holds only application profile and role data.

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, references `auth.users(id) on delete cascade` |
| `email` | `text` | not null, unique, lower-case |
| `full_name` | `text` | not null, 1–120 chars |
| `role` | `text` | not null, default `'admin'`, check in (`owner`, `admin`) |
| `is_active` | `boolean` | not null, default `true` |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: unique `admin_users_email_key (email)`, `admin_users_role_idx (role)`.

Rules:

- Public sign-up is disabled in Supabase Auth. Staff accounts are created by the owner.
- `owner` can manage staff and settings; `admin` can manage catalogue and enquiries. The brief does not require a finer role matrix; adding one requires a decision record.
- Deactivating (`is_active = false`) blocks access immediately; the row and audit history stay.
- No password or token columns. Never copy Supabase session data here.

RLS:

- Staff may `select` their own row.
- `owner` may `select`, `insert`, `update` all rows.
- `admin` may not change roles or deactivate staff.
- No anonymous access.
- The RLS helper `is_staff()` checks `id = auth.uid() and is_active`.

Helper sketch:

```sql
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid() and is_active
  );
$$;
```

`is_owner()` uses the same shape with `role = 'owner'`.

### 3.6 `site_settings`

A single row for public business details. The admin Settings screen edits it.

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, default `'00000000-0000-0000-0000-000000000001'`, check `id = '00000000-0000-0000-0000-000000000001'` |
| `whatsapp_number` | `text` | null, max 30 chars |
| `phone` | `text` | null, max 30 chars |
| `email` | `text` | null, max 254 chars |
| `address` | `text` | null, max 300 chars |
| `opening_hours` | `text` | null, max 500 chars |
| `updated_by` | `uuid` | null, references `admin_users(id) on delete set null` |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Rules:

- Exactly one row, addressed by the fixed UUID. The seed inserts it with empty values; the UI shows bracketed placeholders until the owner supplies real details.
- Public read is intentional: the footer, Contact page and WhatsApp link need these values. Do not store private data here.
- Only staff can update; the update action writes an audit entry.

RLS:

- `anon`, `authenticated`: `select`.
- Staff: `update`.
- No anonymous insert/delete.

### 3.7 `audit_log`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | primary key, default `gen_random_uuid()` |
| `actor_id` | `uuid` | null, references `admin_users(id) on delete set null` |
| `action` | `text` | not null, for example `product.publish`, `category.delete`, `settings.update` |
| `entity_type` | `text` | not null |
| `entity_id` | `text` | null |
| `before_data` | `jsonb` | null |
| `after_data` | `jsonb` | null |
| `created_at` | `timestamptz` | not null, default `now()` |
| `updated_at` | `timestamptz` | not null, default `now()` |

Indexes: `audit_log_created_at_idx (created_at desc)`, `audit_log_entity_idx (entity_type, entity_id)`, `audit_log_actor_idx (actor_id)`.

Rules:

- Append-only. `updated_at` exists for schema consistency and is not changed after insert.

- Writes happen inside the same transaction as the change, through a `security definer` function or the server action's RPC. There is no direct client insert policy.
- Do not put passwords, tokens, full message bodies or unnecessary personal data in `before`/`after`. Store identifiers and changed fields.
- Staff can read the log; only the owner can export it.

---

## 4. Storage bucket

| Bucket | Public | Size limit | MIME types | Purpose |
|---|---|---|---|---|
| `product-images` | yes (read) | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Product cards and galleries |

Policies on `storage.objects`:

- `select` for `anon` and `authenticated` where `bucket_id = 'product-images'`.
- `insert`, `update`, `delete` only for `authenticated` where `public.is_staff()` is true and `bucket_id = 'product-images'`.
- No private bucket is needed; the catalogue collects no customer files.

Object paths: `products/<product_id>/<uuid>.<ext>`. The database stores only the path (`product_images.storage_path`); the app builds the public URL.

---

## 5. RLS summary

**Applied matrix (live, 2026-12-15 — Phase 1 + Phase 3.1):**

| Table | Anonymous | Authenticated |
|---|---|---|
| `categories` | select (all rows) | select; insert/update/delete when `is_staff()` |
| `products` | select published, not deleted (via `status = 'published'`) | select published, not deleted + all rows when `is_staff()`; insert/update when `is_staff()` (no delete — soft delete only) |
| `product_images` | select for published, non-deleted products (via joined `status`) | select; all writes when `is_staff()` |
| `enquiries` | insert (`status = 'new'` enforced by `with check`; rate-limited by trigger) | select/update when `is_staff()` |
| `admin_users` | none | select when `is_staff()` |
| `site_settings` | select | update when `is_staff()` (no INSERT/DELETE grants — the single row is update-only) |
| `audit_log` | none | select when `is_staff()` (writes via redacting trigger backstop only) |

No table allows any other operation; anon has no write grants on any table except the enquiry insert. The SQL tests in `supabase/tests/` must prove each row of this table (pgTAP suite pending local Supabase CLI; the matrix was verified manually via MCP role tests on 2026-12-15 — outputs in `docs/TASKS.md` §7).

**Phase-2 target matrix (proposal):**

| Table | Anonymous | Staff (`admin`) | Owner |
|---|---|---|---|
| `categories` | select | select, insert, update, delete | same |
| `products` | select published, not deleted | select all, insert, update (soft delete only) | same |
| `product_images` | select for published products | all | same |
| `enquiries` | insert only | select, update status | select, update, export |
| `admin_users` | none | select own | select, insert, update all |
| `site_settings` | select | update | update |
| `audit_log` | none | select | select, export |
| `storage.objects` (`product-images`) | select | insert, update, delete | same |

Default deny applies to every operation not listed. The SQL tests in `supabase/tests/` must prove each row of this table.

---

## 6. Triggers and functions

- `set_updated_at()` — sets `updated_at = now()` before update on every table that has it.
- `is_staff()` / `is_owner()` — `security definer`, pinned `search_path`, used by RLS.
- `prevent_category_cycle()` — rejects a `parent_id` that is not top-level or points to itself.
- `publish_product(product_id)` — validates at least one image, sets `status`, `published_at`, and writes the audit entry in one transaction. Exposed only to staff.
- `save_product(...)` — optional RPC for product + image ordering + audit in one transaction. If the Supabase client cannot express the transaction safely, use this function rather than sequential client calls.
- `delete_product(product_id)` — soft delete, unpublish, audit. Never a hard delete.
- `reorder_images(product_id, ordered_ids)` — one transaction.

---

## 7. Seed data

`supabase/seed.sql` is clearly fake and never run against production.

- Inserts the three launch categories: Home Furniture, Office Furniture, Outdoor & More, with empty sub-categories.
- Inserts the single `site_settings` row with empty values.
- May insert clearly labelled sample products for local UI work only. They must use sample names and placeholder prices, never real client data or fabricated awards/statistics.
- Does not create staff auth users. The first owner is created manually in Supabase Auth and mapped in `admin_users`; the exact steps go in `README.md`.

---

## 8. Queries the UI needs

| Query | Filters / order | Index support |
|---|---|---|
| Featured pieces for Home | `featured`, published, not deleted, `published_at desc`, limit 6–8 | `products_featured_idx`, `products_status_deleted_idx` |
| Collections grid | category, sub-category, search, price, availability, published, not deleted; sort newest/price | category, status/deleted, price, created, search index |
| Product by slug | published, not deleted, slug | unique slug index |
| Related pieces | same category, published, not deleted, exclude current, limit 4 | `products_category_id_idx` |
| Admin product list | search, status, category, deleted; paginated | status/deleted, category, search |
| Admin enquiry list | status, date, product; paginated | `enquiries_status_created_idx` |
| Public settings | single row | primary key |

Pagination is server-side with `limit` and an offset or cursor. The public grid never loads the entire catalogue.

---

## 9. Open questions

1. Is `in_stock` / `made_to_order` / `out_of_stock` the right availability vocabulary, or does the owner use another set?
2. Do Office Furniture and Outdoor & More need sub-categories at launch, or only Home Furniture?
3. Maximum images per product (proposed 8) and maximum upload size (proposed 8 MB).
4. Whether a category slug may change after launch (it changes public filter URLs).
5. Retention period for closed enquiries; the privacy notice must state it before launch.

---

## 10. Migration log

| Date | Migration | Applied | Notes |
|---|---|---|---|
| 2026-12-11 | `1796996240_phase1_core_schema` | Yes — Supabase MCP `apply_migration` (remote version `20261211134011`) | 4 tables, `set_updated_at()` trigger, `is_staff()` helper, RLS policies, grants. RLS smoke-tested: anon sees categories + published products only, cannot select enquiries/admin_users, anon insert with `status='closed'` rejected (42501), rollback clean. |
| 2026-12-11 | `1796997070_phase1_security_revoke_default_grants` | Yes — Supabase MCP `apply_migration` (remote version `20261211135213`) | Security remediation C1/C2 (owner-approved after the one-time assessment): revoked platform-default table privileges from `anon`/`authenticated`, minimal re-grants, default-ACL reset for role `postgres`. Verified: `TRUNCATE` and all non-design writes → `42501` for both API roles; anon brochure reads and enquiry insert still work. `supabase_admin` default ACLs not alterable from MCP — future migrations carry their own `revoke all`. |
| 2026-12-15 | `20261215093128_phase3_schema_extensions` (local file renamed from `002_phase3_schema_extensions.sql` — backend-auditor CRITICAL C1: the `002_` prefix broke fresh-DB migration ordering) | Yes — Supabase MCP `apply_migration` (remote version `20261215093128`) | Phase 3.1 foundation per owner directives (DECISIONS.md 2026-12-15): categories.sort_order; products old_price/status/availability/specification/sub_category_id; `product_images`; enquiries.interest + rate-limit trigger + composite indexes; single-row `site_settings`; staff write policies; H1/M1 fixes. Seed executed same day (3/6/6/1 rows). Full verification battery in `docs/TASKS.md` §7. |
| 2026-12-15 | `20261215103000_phase3_audit_fixes` | Yes — Supabase MCP `apply_migration` (remote version `20261215123654`) | Backend-auditor remediation (owner fix threshold: all CRITICAL/HIGH/MEDIUM fixed in-session): status vocabulary + NOT NULL, availability check, nav-slug fix (`home-furniture` → `home`), `audit_log` + write-audit triggers, site_settings policy TO/USING/WITH CHECK + delete-grant revoke, rate-limit normalisation + advisory locks, `categories.parent_id` + hierarchy guards, partial public indexes, site_settings.created_at, specification object check, soft-delete/publish check, boundary length checks. |
| 2026-12-15 | `20261215130000_phase3_rate_limit_phone_fix` | Yes — Supabase MCP `apply_migration` (remote version `20261215123931`) | Completes M8: last-9-digit phone unification in the rate-limit window (`0712…` ≡ `+254712…`) + matching expression index. Verified: mixed-format email variants and country-code phone variants share one counter (6th insert → P0001). |
| 2026-12-15 | `20261215140000_phase3_security_fixes` | Yes — Supabase MCP `apply_migration` (remote version `20261215125538`) | Security-risk-assessor remediation (owner fix threshold: all HIGH/MEDIUM fixed in-session): audit snapshot redaction (settings → changed column names only; products/categories without description/specification); `status`↔`is_published` consistency check + status-based public read policies; site_settings update-only (INSERT/DELETE grants revoked, policy narrowed to FOR UPDATE); enquiries email format + phone length checks; canonical `contact_key` generated column + single advisory lock + junk-phone rejection. All fixes re-verified by manual MCP tests. |

Update this table in the same change that adds a migration. Never mark a migration applied without checking the project.
