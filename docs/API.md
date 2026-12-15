# docs/API.md: China Furniture Center API reference

Owner: backend agent (AGENTS.md Section 14). This is the contract for the catalogue, the admin panel and transactional email.

Status: *implemented for the Phase 3.2 surfaces (see the contract table in §14). Server actions live in `src/features/<domain>/actions.ts`, auth in `src/server/auth-actions.ts`, the webhook in `src/app/api/brevo-webhook/route.ts`.* Keep this file and `docs/DATABASE.md` in sync with every change.

---

## 1. Conventions

- **Server Actions** are used for app mutations: enquiry submission, staff login/logout, product and category changes, enquiry status changes and settings updates.
- **Route Handlers** are used only for webhooks and future multipart uploads / health check (only the Brevo webhook exists in Phase 3.2). Brevo sends are called from server code, never from the browser.
- Every input is validated with Zod at the server boundary, even when the client already validated it.
- Every admin action calls `requireStaff()` or `requireOwner()` itself. Middleware is not an authorisation check.
- Every action returns the same typed result:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: ErrorCode;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
    };
```

- Messages are plain and safe. Never return a database error, stack trace, SQL fragment or secret.
- Mutations that change public content call `revalidateTag` / `revalidatePath` before returning.
- Multi-step writes use a Postgres function/RPC so they run in one transaction.
- Personal data is never put in a URL, a cache key or a log line.

---

## 2. Error codes

| Code | HTTP equivalent | Meaning |
|---|---|---|
| `VALIDATION` | 400 | Input failed Zod validation; `fieldErrors` is populated |
| `UNAUTHENTICATED` | 401 | No valid staff session |
| `FORBIDDEN` | 403 | Signed in but not allowed (for example a non-owner changing staff) |
| `NOT_FOUND` | 404 | Product, category or enquiry does not exist |
| `CONFLICT` | 409 | Duplicate slug, duplicate category name, category still in use |
| `RATE_LIMITED` | 429 | Too many enquiry attempts |
| `CAPTCHA_FAILED` | 400 | Turnstile verification failed (when enabled) |
| `UPLOAD_INVALID` | 400 | Wrong type or failed file-signature check |
| `UPLOAD_TOO_LARGE` | 413 | File exceeds 8 MB |
| `INTERNAL` | 500 | Unexpected failure; details stay in server logs |

`EMAIL_FAILED` is **not** a user-facing error code. Email is best-effort after persistence and is handled by the notification service.

---

## 3. Public action: `submitEnquiry`

**Location:** `src/features/enquiries/actions.ts`
**Called from:** Contact form and Product Detail enquiry form.

**Input (Zod — `src/features/enquiries/schemas.ts`, `enquiryInputSchema`):**

```ts
const optionalEmail = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.email().min(3).max(254).nullable().optional(),
);

const enquiryInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(7).max(30),
  email: optionalEmail,
  message: z.string().trim().min(1).max(3000),
  interest: z.string().trim().max(200).nullable().optional(),
  productId: z.uuid().optional(),
  website: z.string().max(0).optional(), // honeypot; must stay empty
});
```

Turnstile validation is **not** implemented yet (Turnstile is deferred to the hardening pass — docs/DECISIONS.md).

**Result:** `ActionResult<{ enquiryId: string | null }>` (null only for the honeypot path, which silently pretends success).

**Sequence:**

1. Honeypot check (`website` must stay empty) — bots get a silent success.
2. Validate the input with the enquiry Zod schema (name 1–120, phone 7–30, optional email 3–254 format, message 1–3000, optional interest ≤200, optional productId uuid).
3. Confirm the product is published when `productId` is present.
4. Insert through the `insert_enquiry()` security-definer RPC: forces `status = 'new'`, verifies the product reference, applies the rate-limit trigger (5 per 10 minutes per canonical phone key **and** per normalised email — see §12), and writes the redacted audit row in one transaction (anon has no SELECT grant on enquiries, so a plain insert cannot return the id).
5. Call `sendEnquiryEmails(enquiry, settings)` inside a defensive `try/catch`; a mail failure never fails the enquiry. When Brevo returned a messageId and the service-role key is configured, record `enquiry.email.sent` via `record_enquiry_event()`.
6. Invalidate the `admin-enquiries` tag.
7. Return `{ ok: true, data: { enquiryId } }`; the page redirects to `/enquiry-confirmation`.

**Errors:** `VALIDATION`, `RATE_LIMITED`, `NOT_FOUND` (unknown product), `INTERNAL`.

The action never returns the submitted name, phone, email or message in the response.

---

## 4. Auth actions

### `signIn`

**Location:** `src/server/auth-actions.ts`
**Input:** `{ email: string; password: string }`
**Result:** `ActionResult<{ redirectTo: string }>` (declared type; on success the action calls `redirect("/admin/dashboard")` and never returns).

- Calls Supabase Auth with the server client; sessions persist in httpOnly, SameSite=lax cookies (@supabase/ssr).
- Enforces MFA when the temporary bypass below is inactive: a password-only (AAL1) session is signed out and rejected; the session must also map to an active `admin_users` row.
- ⚠️ **TEMPORARY (2026-12-16):** `BYPASS_AAL2_TEMPORARILY = true` in `src/server/auth-actions.ts` and `src/server/auth.ts` skips the AAL2 check so the initial admin can sign in and enroll TOTP. The owner MUST set both flags to `false` — see `docs/ADMIN-SETUP.md`.
- One generic message for every failure mode; no account enumeration.
- On success, redirects to `/admin/dashboard`.
- Never logs the password or the full email.

### `signOut`

**Location:** `src/server/auth-actions.ts`
**Input:** none

- Clears the Supabase session and redirects to `/admin/login`.

The proxy (`src/proxy.ts`) refreshes sessions and redirects unauthenticated `/admin/*` requests to `/admin/login`. Every admin action and page still calls `requireStaff()` (which also enforces AAL2 MFA — currently behind the temporary `BYPASS_AAL2_TEMPORARILY` flag in `src/server/auth.ts`, see `docs/ADMIN-SETUP.md`).

---

## 5. Product actions

**Location:** `src/features/products/actions.ts` (schemas in `src/features/products/schemas.ts`).
**Authorisation:** `requireStaff()` is the first check inside every action (the audit-mandated AAL2 guard). Writes use the staff session client, so RLS staff policies and the write-audit trigger (attribution) remain in force.

**Schemas (live):**

```ts
const productInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  categoryId: z.uuid(),
  subCategoryId: z.uuid().nullable().optional(),
  // numeric(14,2); "" / null = no price ("Price on request" on the public site)
  price: nullablePrice.optional(),
  oldPrice: nullablePrice.optional(),
  description: z.string().trim().max(10000).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  specification: z.record(z.string(), z.unknown()).nullable().optional(),
  availability: z.enum(["in_stock", "made_to_order", "out_of_stock"]).nullable().optional(),
  featured: z.boolean().optional(),
  status: z.enum(["draft", "published"]).optional(),
});
```

`nullablePrice` coerces `""`/`null` to `null`, enforces `>= 0`, `<= 999999999999.99` and at most two decimal places. Both create and update refine `oldPrice > price` when both are present; `updateProduct` additionally validates the merged pair against the stored row (`validateMergedPrice`).

### `createProduct(input)`

**Result:** `ActionResult<{ productId: string; slug: string }>`

- Inserts through the session client (`is_published` derived from `status`); default status `draft`, default `featured` false.
- Error mapping: `23505` → `CONFLICT` (duplicate slug), `23503` → `NOT_FOUND` (category), `23514`/`22003`/`P0001` → `VALIDATION`, anything else → `INTERNAL`.
- Invalidates the `products`, `categories` and `admin-products` cache tags.

### `updateProduct(input)`

`updateProductInputSchema` = `productId` (uuid) plus every create field optional. Cannot edit a soft-deleted product (`CONFLICT`); missing row → `NOT_FOUND`; merged price invariant → `VALIDATION` with `fieldErrors.oldPrice`. Invalidates the same tags. Phase 3.4 verification: every editable `products` column is covered (name, slug, category, sub-category, price, old price, description, image_url, specification, availability, featured, status↔is_published); `deleted_at` and the timestamps are system-managed, and `product_images` gallery writes remain the separate upload flow (§9, not implemented).

### `deleteProduct(productId: string)`

**Result:** `ActionResult<null>`

- Soft delete only: sets `status = 'draft'`, `is_published = false`, `deleted_at = now()`. Enquiries keep their reference.
- `NOT_FOUND` when the row does not exist. No hard delete exists.
- Invalidates `products`, `categories`, `admin-products`.

### `setProductStatus(productId: string, status: "draft" | "published")`

**Result:** `ActionResult<{ status: string }>`

- `productStatusInputSchema` validates both arguments; sets `status` and `is_published` together.
- A soft-deleted product is rejected with `CONFLICT`; missing row → `NOT_FOUND`. Invalidates `products`, `admin-products`.

### `toggleFeatured(productId: string, featured: boolean)`

**Result:** `ActionResult<{ featured: boolean }>`

- `toggleFeaturedInputSchema` validates both arguments; soft-deleted product → `CONFLICT`. Invalidates `products`, `admin-products`.

**Not implemented in Phase 3.2:** `bulkDeleteProducts`, `removeProductImage`, and the `product_images` write flow (the table and public read query exist; the admin uploader route is a later task). Publishing does not yet require an image at the action layer — `imageUrl` and `product_images` are optional.

---

## 6. Category actions

**Status: proposed — NOT implemented in Phase 3.2.** Public reads live in `src/features/categories/queries.ts` (`getCategories()`, `listCategoriesWithChildren()`). The signatures below remain the design contract for the next backend task.

**Location (planned):** `src/features/categories/actions.ts`
**Authorisation:** `requireStaff()`.

### `createCategory`

**Input:**

```ts
const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(500).optional(),
  sortOrder: z.number().int().nonnegative().default(0),
});
```

**Result:** `ActionResult<{ categoryId: string }>`

- A sub-category must point to a top-level category; two levels maximum.
- Slug and name conflicts return `CONFLICT`.
- Revalidates `categories` and `products`.

### `updateCategory`

Same shape plus `categoryId`. Renaming does not change the slug unless `slug` is supplied. A category cannot become its own parent or create a cycle.

### `reorderCategories`

**Input:** `{ parentId: string | null; orderedIds: string[] }`
**Result:** `ActionResult<null>`

- Updates `sort_order` in one transaction.
- Revalidates `categories`.

### `deleteCategory`

**Input:** `{ categoryId: string }`
**Result:** `ActionResult<null>`

- Rejected with `CONFLICT` when the category has children or products.
- Deletes only an empty category; writes an audit entry.

---

## 7. Enquiry actions

**Location:** `src/features/enquiries/actions.ts`
**Authorisation:** `requireStaff()`.

### `updateEnquiryStatus(enquiryId: string, status: "new" | "contacted" | "closed")`

**Result:** `ActionResult<{ status: string }>`

- `requireStaff()` first; arguments validated with Zod (`enquiryId` uuid, status enum).
- Updates through the staff session client (RLS staff policy is the backstop).
- The audit row is written in the same transaction by the DB trigger `audit_enquiry_status_changes` — actor from `auth.uid()`, before/after `status` only (no contact data). There is no separate audit call in the action.
- `NOT_FOUND` when the enquiry does not exist; `INTERNAL` otherwise. Invalidates the `admin-enquiries` tag.
- Does not send an automatic customer email; staff contact the visitor directly.

### `getEnquiries()`

**Result:** `ActionResult<AdminEnquiry[]>`

- Staff-only read adapter for the admin dashboard (Phase 3.4 owner contract): `requireStaff()` first, then `listAdminEnquiries({})` (newest first, all statuses).
- No input parameters; the output boundary is validated by the Zod row schema inside `listAdminEnquiries` (invalid rows are skipped).
- Server actions are normally reserved for mutations (AGENTS.md §8); this is the recorded exception for the admin client (docs/DECISIONS.md). Nothing is exposed publicly.

No action exposes an enquiry list publicly. Admin reads go through `src/features/enquiries/queries.ts` (`listAdminEnquiries({ status?, limit? })`), which calls `requireStaff()` first and returns `[]` for non-staff; the session client + RLS are the second line of defence. `getEnquiries()` is the staff-only adapter used by the admin client.

Email delivery events (`enquiries.email_status`) are written by the Brevo webhook (§9) and `submitEnquiry` only; they never change the workflow status.

---

## 8. Settings action

**Location:** `src/features/settings/actions.ts`
**Authorisation:** `requireStaff()` (live); the owner-only restriction is a later `is_owner()` pass.

**Live table (2026-12-15):** `site_settings` — single row, integer `id = 1`, typed columns `address`, `phone`, `email`, `hours`, `whatsapp`. RLS: public select ("Public can read site settings"), staff update only ("Staff can modify site settings", `for update`); authenticated has no INSERT/DELETE grants. See `docs/DATABASE.md` §1b.

### `updateSiteSettings`

**Authorisation (live):** `requireStaff()` — the owner-only restriction is not yet enforced in the action; the live RLS policy allows any active staff row to update `site_settings`. Revisit with `is_owner()` in a later pass.

**Input (`siteSettingsSchema` — `src/features/settings/schemas.ts`):**

```ts
const siteSettingsSchema = z.object({
  address: z.string().trim().max(300).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z.email().max(254).nullable().optional(), // "" preprocesses to null
  hours: z.string().trim().max(500).nullable().optional(),
  whatsapp: z.string().trim().max(30).nullable().optional(),
});
```

**Result:** `ActionResult<null>`

- Updates the single `site_settings` row (`id = 1`), setting only the supplied fields.
- Missing row → `NOT_FOUND`; DB errors → `INTERNAL`; invalid input → `VALIDATION` with field errors.
- The redacted `site_settings.update` audit row (changed column names only) is written by the DB write-audit trigger in the same transaction. The live table has no `updated_by` column.
- Revalidates the `settings` tag so the footer and Contact page refresh.
- Empty values remain empty; the UI renders the bracketed placeholders from `src/config/site.ts`.

---

## 9. Route handlers

### `POST /api/brevo-webhook`

**Implemented** (`src/app/api/brevo-webhook/route.ts`).
**Purpose:** receive Brevo transactional-email events (delivery, bounce, spam, engagement).

**Auth (layered, in order):**

1. **IP allowlist** against the official Brevo webhook ingress ranges (default `1.179.112.0/20,172.246.240.0/20`, env-overridable via `BREVO_WEBHOOK_IPS`). Fails closed in production when the allowlist is empty. A request with no `x-forwarded-for` header is tolerated only outside production (`NODE_ENV !== "production"`). The first `x-forwarded-for` hop is used; the deployment proxy must overwrite inbound values (Vercel does). IPs are parsed as strict canonical dotted-quad IPv4 — hex (`0x…`), whitespace, leading zeros, out-of-range octets and wrong CIDR forms are rejected.
2. **Constant-time bearer token** compared against `BREVO_WEBHOOK_SECRET` using SHA-256 digests and `timingSafeEqual` (`Authorization: Bearer <secret>`, configured on the Brevo webhook).

Brevo does not sign webhooks, hence this layered scheme (docs/DECISIONS.md).

**Payload:** JSON with `event` (string, required); the enquiry is identified by `X-Mailin-custom` (the enquiry id set in the outgoing email headers), which must be a UUID. `email`, `message-id`, `ts_epoch` are read when present. **Recipient binding:** when the payload includes `email`, it must match either the enquiry's visitor email or the business inbox (`site_settings.email`, recipient of the admin notification) — a mismatch is acknowledged (`200`) without changing any status.

**Event mapping (`enquiries.email_status`):**

| Brevo event | `email_status` |
|---|---|
| `request`, `sent` | `sent` |
| `delivered` | `delivered` |
| `hard_bounce`, `soft_bounce`, `blocked` | `bounced` |
| `spam`, `complaint` | `spam_reported` |
| `open`, `opened`, `click`, `clicked` | `engaged` |

The workflow `status` (`new`/`contacted`/`closed`) is never touched — staff manage it (DESIGN.md §9). Each accepted transition writes `email_status` and a redacted audit row through the service-role `record_enquiry_event()` RPC (execute: service_role only).

**Idempotent and monotonic:** lifecycle rank `sent` (1) < `delivered` (2) < `engaged`/`bounced`/`spam_reported` (3). An event whose target rank is at or below the current `email_status` is skipped — the three terminal states share rank 3, so the first terminal event wins and is never overwritten by a later one.

**Responses:**

- `200 { ok: true }` — processed, skipped, recipient mismatch, unknown event, invalid mapping, unknown enquiry, or unreadable JSON (no retry storms).
- `401 { ok: false }` — allowlist or bearer-token failure.
- `500 { ok: false }` — transient database failure (Brevo retries).

### `POST /api/admin/uploads/product-image`

**Status: proposed — NOT implemented in Phase 3.2.**
**Purpose:** upload one product image.
**Auth:** staff session checked in the handler.
**Body:** `multipart/form-data` with `file`, `productId` (optional for a new product) and `altText`.

**Validation:**

- MIME type in `image/jpeg`, `image/png`, `image/webp`.
- Size at most 8 MB.
- File signature matches the declared type.
- Filename is generated server-side; never trust the client filename.

**Success:** `200 { ok: true, data: { storagePath, publicUrl } }`
**Errors:** `UNAUTHENTICATED`, `FORBIDDEN`, `UPLOAD_INVALID`, `UPLOAD_TOO_LARGE`, `INTERNAL`.

The handler writes to `product-images` under `products/<productId or draft>/<uuid>.<ext>`. It does not create the product row; the product action saves the returned paths in one transaction.

### `GET /api/health`

**Status: proposed — NOT implemented in Phase 3.2.**
**Purpose:** uptime and deployment check.
**Auth:** none.
**Response:** `200 { ok: true, data: { status: "ok", database: "ok" } }`.

- Does not expose versions, environment names or connection strings.
- Returns `503` with `{ ok: false, error: { code: "INTERNAL", message: "Unavailable" } }` when the database check fails.

---

## 10. Brevo email interface

**Location:** `src/lib/brevo.ts` (server-only transport; the provider-agnostic `src/server/notifications/` refactor is a recorded deviation — docs/DECISIONS.md, Phase 3.2). Env comes from `src/lib/env.server.ts`.

```ts
type EnquiryEmail = {
  enquiryId: string;
  productName: string | null;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  interest: string | null;
};

async function sendEnquiryEmails(
  enquiry: EnquiryEmail,
  settings: SiteSettings | null,
): Promise<{ adminMessageId: string | null; customerMessageId: string | null }>;
```

**Behaviour:**

1. Requires `BREVO_SENDER_EMAIL` (verified business sender) and `BREVO_API_KEY`; without either (or with a bracketed placeholder business inbox) the module mock-logs identifiers only and never calls the provider.
2. Send the admin notification to the business inbox in `site_settings.email`; reply-to is the visitor's email when present.
3. If `enquiry.email` exists, send the customer confirmation from the verified sender with reply-to the business inbox.
4. All enquiry fields are HTML-escaped before entering email bodies.
5. Each message carries `headers: { "X-Mailin-custom": enquiryId }` so Brevo echoes the enquiry id in every webhook event.
6. Log only a correlation id and provider status code on failure. Never log the message body, email address or phone number.
7. Never throw to the caller; the enquiry is already persisted.

**Brevo call:** `POST https://api.brevo.com/v3/smtp/email` with `api-key` and JSON. The API key comes from `BREVO_API_KEY` through `src/lib/env.server.ts`, never from a component or a client bundle.

---

## 11. Server-only queries

These are functions in `features/*/queries.ts`, not public API routes. They use the Supabase server client and return typed data.

| Function | File | Consumer | Notes |
|---|---|---|---|
| `getProducts({ categorySlug?, featured?, limit? })` | `src/features/products/queries.ts` | Collections, category pages | RLS returns published, non-deleted rows only; newest first; `limit` capped at 50 (default 50); cached with tags `products` + `categories`; returns `[]` when Supabase is unconfigured or options fail Zod |
| `getProductBySlug(slug)` | same | Product Detail | published rows via RLS; includes `product_images` ordered by `sort_order`; slug validated with `slugSchema`; cached tag `products` |
| `getFeaturedProducts(limit = 6)` | same | Home `FeaturedPieces` | `getProducts({ featured: true, limit })` |
| `listRelatedProducts(categoryId, excludeId, limit = 4)` | same | `RelatedProducts` | same category, excludes current product, limit capped at 12; cached tag `products` |
| `getProductNames()` | same | Contact form product dropdown | `{ id, name }[]`; cached tag `products` |
| `listPublishedSlugs()` | same | Product Detail `generateStaticParams` | build-time slug list; `[]` when unconfigured |
| `getCategories()` / `listCategoriesWithChildren()` | `src/features/categories/queries.ts` | category routes, forms | sorted by `sort_order`; two levels; cached tag `categories`; `[]` when unconfigured |
| `getSiteSettings()` | `src/features/settings/queries.ts` | Footer, Contact, layout wiring | single row (`id = 1`), public columns only; `null` when unconfigured/unreadable; cached tag `settings` |
| `listAdminEnquiries({ status?, limit? })` | `src/features/enquiries/queries.ts` | Admin Enquiries | staff only — `requireStaff()` first, returns `[]` for non-staff; session client so RLS is the backstop |

**Not implemented yet (later Phase 3 tasks):** `listAdminProducts`, `getAdminProduct`, `countDashboardStats`, and the filtered/sorted/paginated Collections query (category/sub-category/search/price/availability/sort/pagination).

All public reads are cached with `unstable_cache` tags (`products`, `categories`, `settings`); mutations invalidate through `invalidateTag()` (`revalidateTag(tag, { expire: 0 })` in Next 16.5).

---

## 12. Rate limits

| Surface | Proposed limit | Storage |
|---|---|---|
| Public enquiry action | 5 per 10 minutes per IP, plus a global backstop | **Proposed — deferred** to the hardening pass (docs/DECISIONS.md); the live quota is the DB backstop row below. Turnstile adds on top in the same pass |
| Public enquiry action (DB backstop, live 2026-12-15, hardened Phase 3.2) | 5 per 10 minutes per canonical phone key **and** per normalised email | `check_enquiry_rate_limit()` trigger on `enquiries` — counts both the phone key (`contact_key` = last 9 digits, so `+254`/leading-0 variants unify) and `lower(btrim(email))` when email is supplied; one advisory lock per key (seeds 1/2); exceeding either quota raises `P0001` with a friendly message; rejects junk phone contacts (<7 digits); forces `created_at := now()`; email (3–254, format) and phone (7–30) checks at the DB. No IP storage. Phase 3.2 security remediation C-1: the earlier single-key trigger left the email dimension uncounted, which is why the dual-key count now exists |
| Admin login | 5 failed attempts per 10 minutes per IP | **Proposed** — Supabase Auth rate limits apply; no app-layer limiter implemented yet |
| Upload route | 20 uploads per 10 minutes per staff user | **Proposed** — upload route not implemented yet |

The public form is the only anonymously writable surface. If Turnstile is enabled, verify the token on the server before the database write.

---

## 13. Security checklist for every action/route

- [ ] Zod schema at the boundary.
- [ ] `requireStaff()` / `requireOwner()` inside the action or handler.
- [ ] RLS policy exists and is tested for the operation.
- [ ] No raw SQL string concatenation.
- [ ] No secret, token or personal data in the response or logs.
- [ ] Multi-step writes use one transaction/RPC.
- [ ] Audit entry for sensitive changes.
- [ ] Revalidation tags updated after success.
- [ ] Error messages are plain and do not reveal whether an account or record exists.
- [ ] Rate limit applied where the surface is public or credential-based.

---

## 14. Contract status

| Surface | Status |
|---|---|
| `submitEnquiry` | **Implemented** (Phase 3.2) — Zod + honeypot → `insert_enquiry()` RPC → Brevo best-effort → redacted audit; RATE_LIMITED/NOT_FOUND/VALIDATION/INTERNAL |
| `signIn` / `signOut` | **Implemented** (Phase 3.2) — `src/server/auth-actions.ts`; Supabase Auth via @supabase/ssr httpOnly cookies; AAL2 MFA enforced + active `admin_users` check; generic failure message. ⚠️ **TEMPORARY (2026-12-16):** AAL2 bypass flag in `auth.ts` + `auth-actions.ts` for initial TOTP enrollment — see `docs/ADMIN-SETUP.md` |
| Product actions | **Implemented** (Phase 3.2) — `createProduct`, `updateProduct`, `deleteProduct` (soft), `setProductStatus`, `toggleFeatured`; all `requireStaff()`; audit via DB triggers. Not implemented: `bulkDeleteProducts`, `removeProductImage` |
| Category actions | Not implemented (queries live: `getCategories`, `listCategoriesWithChildren`) |
| Enquiry actions | **Implemented** (Phase 3.4) — `updateEnquiryStatus` (staff) + status-only audit trigger; `getEnquiries()` staff-gated read adapter; `listAdminEnquiries` query live |
| Settings action | **Implemented** (Phase 3.2) — `updateSiteSettings` (`requireStaff()`, update-only row, redacted audit trigger) |
| Upload route | Not implemented |
| Health route | Not implemented |
| Brevo notification service | **Implemented** (Phase 3.2) — `src/lib/brevo.ts` send + mock mode (recorded deviation from `src/server/notifications/`, docs/DECISIONS.md) |
| Brevo webhook | **Implemented** (Phase 3.2) — `POST /api/brevo-webhook`: IP allowlist → constant-time bearer → event → `email_status` + redacted audit; monotonic + idempotent |

The frontend may build against typed mocks in `src/features/<domain>/mocks.ts` until the backend delivers the real signatures. Any breaking contract change is announced in `docs/TASKS.md` first.
