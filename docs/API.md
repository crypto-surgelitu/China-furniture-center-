# docs/API.md — China Furniture Center API reference

Backend surface: Server Actions for app mutations and server-only queries,
route handlers only for webhooks/external callbacks (AGENTS.md Section 8).
Every action returns the shared typed result:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ErrorCode; message: string; fieldErrors?: Record<string, string[]> } };
```

`ErrorCode` (`src/lib/result.ts`): `VALIDATION`, `UNAUTHENTICATED`,
`FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `CAPTCHA_FAILED`,
`UPLOAD_INVALID`, `UPLOAD_TOO_LARGE`, `INTERNAL`. Messages are plain and safe;
internal error text and stack traces never reach the UI.

---

## 1. Auth and guards

- **Login policy (2026-12-17):** admin auth is password-only. `requireStaff()`
  checks a valid Supabase session mapped to an ACTIVE `admin_users` row and no
  longer enforces AAL2/TOTP (owner decision — see `docs/DECISIONS.md`).
  TOTP/AAL2 is disabled and not required for staff login; `verifyTotp()` and
  the `/admin/login/totp` routes were removed (Phase 3.15). TOTP can be
  re-enabled later via a desktop authenticator (no phone required).
- **Central guards** (`src/server/auth.ts`): `requireStaff()` (active staff
  row), `requireOwner()` (staff row with `role = 'owner'`), and
  `requireStaffSession()` (the active-row lookup behind `requireStaff()`).
  Every admin page and server action checks auth itself; `src/proxy.ts` is a
  convenience gate for signed-out `/admin/*` requests, never the only check.
  `StaffUser` is `{ id, email, role, displayName, initials }`. `displayName`
  resolves from the Supabase Auth `user_metadata` name (`full_name`, `name`,
  `display_name`), then the email local-part, then the email — `admin_users`
  has no name column (schema + live verified 2026-12-17); `initials` derive
  from `displayName`.
- **Session client:** `createSupabaseServerClient()` from
  `@/lib/supabase-server` (async; every call is awaited). Staff writes go
  through the session client so RLS policies and audit triggers stay in force.
- **Rate limiting (Phase 4.1, hardened Phase 5.1):** `src/lib/rate-limit.ts` is
  an in-memory sliding-window limiter guarding `signIn` (5 failed attempts /
  15 min, keyed by lowercased email + client IP) and
  `sendPasswordResetEmail` (3 sends / 15 min, keyed by email + client IP;
  throttled requests return the same generic success). `resolveClientIp()`
  reads the trusted Vercel forwarding headers (`x-vercel-forwarded-for`,
  `x-forwarded-for`, `x-real-ip`) and takes the left-most valid IP hop; a
  request with no usable forwarding header resolves to `local`. Loopback /
  local requests bypass the limiter **only** when `NODE_ENV !== 'production'`
  (development convenience); production always enforces. State is per-process
  (a serverless restart resets counters); a shared store is still required
  before production scale-up — tracked in `docs/TASKS.md`.
- **Database writes:** no raw SQL string concatenation; Supabase client
  queries or RPCs only. Public catalogue reads are cached with
  `unstable_cache` and invalidated by tag (`products`, `categories`,
  `settings`, `admin-enquiries`, `admin-products`).

---

## 2. Staff auth actions (`src/server/auth-actions.ts`, `'use server'`)

#### `signIn(email: string, password: string)`

- **Result:** `{ success: true; redirectTo: string } | { success: false; error: string }`.
- Zod: `email` trim/email/max 254, `password` 1–200 chars.
- Calls `signInWithPassword`, then verifies the user maps to an ACTIVE
  `admin_users` row (otherwise signs out and returns the generic error).
  Always returns `redirectTo: '/admin/dashboard'` — password-only policy, no
  TOTP redirect.
- Invalid input or bad credentials → one generic `{ success: false, error }`
  (no account enumeration).
- Rate limit: 5 failed attempts per 15 minutes per lowercased email and per
  client IP (in-memory). Exceeding either returns the plain "Too many sign-in
  attempts..." message with the wait time; successful sign-ins do not count.
  Loopback requests in development skip the limiter; production enforces it.

#### `sendPasswordResetEmail(email: string)`

- **Result:** `{ success: true; message: string } | { success: false; error: string }`.
- Zod-validates email format (trim, lowercase, email, max 254), then calls
  `resetPasswordForEmail(email, { redirectTo })` with
  `redirectTo = <NEXT_PUBLIC_APP_URL ?? NEXT_PUBLIC_SITE_URL ?? http://localhost:3000>/reset-password`.
  `NEXT_PUBLIC_APP_URL` is optional in `src/lib/env.ts`. The target origin
  must be in Supabase Auth → URL Configuration.
- **Non-enumeration:** every valid email returns the same generic success
  message whatever Supabase answers (unknown account, rate limit, delivery
  failure). Invalid format returns `{ success: false, error }`.
- Rate limit: 3 sends per 15 minutes per email and per client IP (in-memory,
  sends counted). A throttled request still returns the same generic success
  message. Loopback requests in development skip the limiter; production
  enforces it.

#### `signOut()`

- Clears the Supabase session through `createSupabaseServerClient()`, expires
  the `admin_pin_verified` gate cookie (Phase 12b: empty value, `maxAge: 0`),
  then redirects to `/admin/gate` while the PIN gate is active (configured
  `ADMIN_ACCESS_PIN`, or production where an unset PIN fails closed) and to
  `/admin/login` only when the gate is disabled (PIN-less development
  checkout; Phase 12d). Redirecting straight to the gate avoids caching the
  `/admin/login` → `/admin/gate` server redirect in the App Router client
  router, which otherwise replayed on the next successful PIN submit and
  bounced the visitor back to the gate. Used as `<form action={signOut}>` in
  `src/components/admin/admin-top-header.tsx`.

#### `updatePassword(newPassword: string)` (recovery session)

- **Result:** `{ success: true; message: string } | { success: false; error: string }`.
- Zod: 1–200 characters. Requires a valid Supabase session (`getUser()`
  first — the recovery session from the emailed reset link), then calls
  `auth.updateUser({ password })`. Missing/expired session → plain error,
  never a throw. Wired to the `/reset-password` form.

#### `updateStaffPassword(newPassword: string)` (staff settings)

- **Result:** `{ success: true; message: string } | { success: false; error: string }`.
- `requireStaffSession()` runs first (unauthenticated callers always get
  "Sign in to continue."), then Zod 1–200 and
  `auth.updateUser({ password })` on the live session client
  (`createSupabaseServerClient()`, never the service-role client). A Supabase
  Auth rejection is returned as `{ success: false, error: error.message }`
  and never reported as success. Wired to the Settings change-password form,
  which renders the error in its alert banner.

---

## 2.1 Admin PIN gate (`src/server/pin-actions.ts`, `'use server'`)

Pre-login gate in front of the admin area (Phase 12b). The PIN lives only in
the server-only `ADMIN_ACCESS_PIN` environment variable (read through
`src/lib/env.ts`; never a `NEXT_PUBLIC_` variable, never in the client bundle).

#### `verifyPin(pin: string)`

- **Result:** `{ success: true } | { success: false; error: string }`.
- Zod: string, 1–128 characters. Any malformed or wrong PIN returns the same
  plain `Invalid PIN.` (no hint about length or format).
- **Gate disabled:** when `ADMIN_ACCESS_PIN` is unset, returns
  `{ success: true }` in development; in production it fails closed with
  `Access is not configured.` so a missing deployment variable can never
  silently remove the gate.
- **Timing safety:** the submitted PIN and the configured PIN are both
  SHA-256 digested and compared with `crypto.timingSafeEqual` on fixed 32-byte
  buffers. Hashing first keeps the buffers equal-length (raw `timingSafeEqual`
  throws on a mismatch, and an explicit length check would leak the PIN
  length).
- **Rate limit:** 5 failed attempts per 15 minutes per client IP, using the
  same in-memory limiter as `signIn` (`resolveClientIp`). Throttled attempts
  return `Too many attempts. Please wait a few minutes and try again.`
  Loopback requests in development skip the limiter; production enforces it.
- **Success:** sets the `admin_pin_verified` cookie to
  `crypto.randomUUID()` — never the PIN — with `httpOnly`, `Secure`,
  `SameSite=Lax`, `path=/` and `maxAge` 28800 (8 hours), then returns
  `{ success: true }`.

#### `isPinGateEnabled()` (`src/lib/pin-middleware.ts`, not a server action)

- Pure helper shared by `checkPinCookie()` and `signOut()` (Phase 12d):
  `true` when `ADMIN_ACCESS_PIN` is configured, or in production where an
  unset PIN fails closed; `false` only in a PIN-less non-production checkout
  (gate disabled). Keeps the "is the gate on?" rule in one place.

#### `checkPinCookie()` (`src/lib/pin-middleware.ts`, not a server action)

- Server-only helper for Server Components / Actions / Route Handlers. Reads
  the request cookie through `next/headers` and returns `true` when the value
  is a v4 UUID, `false` otherwise. When the gate is disabled
  (`isPinGateEnabled()` false: no `ADMIN_ACCESS_PIN` outside production) it
  returns `true`, so a PIN-less development checkout is not stuck on the gate
  screen. Not usable in the edge proxy (`next/headers` is unavailable there).
- The cookie is a gate signal, not an authorization credential: it is random,
  not stored server-side, and forging it only bypasses the PIN screen — the
  staff session (Supabase Auth) and `requireStaff()` remain the real access
  control.

---

## 3. Public actions

#### `submitEnquiry(input: EnquiryInput)` — `src/features/enquiries/actions.ts`

- **Result:** `ActionResult<{ enquiryId: string | null }>`.
- **Input contract** (`enquiryInputSchema`, `src/features/enquiries/schemas.ts`):
  `name` 1–120, required `phone` 7–30, optional `email` (3–254, format),
  `message` 1–3000, optional `interest` ≤ 200, optional `productId` (UUID),
  optional honeypot `website` (must be empty; filled → silent success with
  `enquiryId: null`).
- **Product check:** when `productId` is supplied, the product must exist and
  be `published` (otherwise `NOT_FOUND`).
- **Write:** through the `insert_enquiry` security-definer RPC, which forces
  status `'new'`, verifies the published product reference, applies the
  database rate-limit trigger (5 enquiries per 10 minutes on dual keys —
  phone key and normalised email key), and writes the redacted audit row in
  one transaction. `RATE_LIMITED` maps to "Too many enquiries..." with a
  10-minute wait message.
- **Email:** after the insert, Brevo admin notification + visitor
  confirmation (`sendEnquiryEmails` in `src/lib/brevo.ts`) run best-effort
  inside `try/catch`; a mail failure never fails the enquiry. Provider
  acceptance records `enquiry.email.sent` / `enquiry_email_status = sent` via
  the `record_enquiry_event` RPC when the service-role key is configured.
- Invalidates the `admin-enquiries` tag.

There are no other anonymous write actions (no cart, checkout, payment or
customer account surfaces).

---

## 4. Staff product actions (`src/features/products/actions.ts`)

All actions call `requireStaff()` first, validate with the Zod schemas in
`src/features/products/schemas.ts`, write through the session client, and
return the shared `ActionResult`. Products are soft-deleted; there is no hard
delete.

| Action | Input | Result | Notes |
|---|---|---|---|
| `createProduct(input)` | `ProductInput` | `{ productId, slug }` | Status defaults to `draft` (`is_published` follows status). Postgres errors map to `CONFLICT` (duplicate slug, `23505`), `NOT_FOUND` (missing category, `23503`), `VALIDATION` (`23514`/`22003`/`P0001`) or `INTERNAL`. |
| `updateProduct(input)` | `UpdateProductInput` (all optional except `productId`) | `{ productId, slug }` | Rejects missing products (`NOT_FOUND`) and soft-deleted products (`CONFLICT`); validates the merged `old_price > price` invariant before writing. |
| `deleteProduct(productId)` | UUID | `null` | Soft delete: removes the product's `product-images` bucket objects (service-role storage client), deletes its `product_images` rows, then sets `deleted_at`, `status = 'draft'`, `is_published = false`. `NOT_FOUND` when absent. |
| `setProductStatus(productId, status)` | UUID + `draft` / `published` | `{ status }` | Rejects soft-deleted products (`CONFLICT`); keeps `is_published` equal to `status = 'published'`. |
| `toggleFeatured(productId, featured)` | UUID + boolean | `{ featured }` | Rejects soft-deleted products (`CONFLICT`). |
| `uploadProductImage(productId, file)` | UUID + `File` | `{ success: true; publicUrl }` \| `{ success: false; error }` | Staff-only. Accepts `image/jpeg`, `image/jpg`, `image/png`, `image/webp`, `image/gif`; verifies the MIME type AND the file's magic bytes; max 5 MB. Uploads to the public `product-images` bucket via the service-role storage client at `<productId>/<timestamp>-<sanitized-name>` (`upsert: false`) and inserts the matching `product_images` row (next `sort_order`). On failure the uploaded object is removed so no orphan remains. |
| `deleteProductImages(urls)` | `string[]` (stored URLs or bare bucket paths) | `{ success: true }` \| `{ success: false; error }` | Staff-only. Extracts each bucket object path from the URL (`.../object/public/product-images/<path>` → `<path>`), removes the objects via the service-role storage client and deletes the matching `product_images` rows. Non-bucket values (e.g. seed `images/*.webp` static paths) skip bucket removal but still lose their rows. |

Product schema constraints: `price`/`old_price` are nullable numeric(14,2)
(empty string/null = no price; price-on-request), `old_price` must exceed
`price` when both are set; slug matches `^[a-z0-9]+(?:-[a-z0-9]+)*$`;
availability is `in_stock`, `made_to_order` or `out_of_stock`;
`specification` is a JSON object.

Tag invalidation: product mutations invalidate `products`,
`admin-products` (and `categories` on create/update/delete); `products` and
`categories` cache entries both depend on `products`/`categories`. Image
uploads/removals invalidate `products` and `admin-products` (galleries ride
the product cache scope).

---

## 4.1 Staff category actions (`src/features/categories/actions.ts`)

All actions call `requireStaff()` first, validate with the Zod schemas in
`src/features/categories/schemas.ts`, write through the session client (RLS
backstop: `categories_staff_*` and `products_staff_update`), and return the
shared `ActionResult`.

| Action | Input | Result | Notes |
|---|---|---|---|
| `createCategory(input)` | `CategoryInput` (name, slug, optional `parentId`, description, sortOrder) | `{ categoryId }` | `parentId` creates a sub-category; the DB allows two levels (`prevent_category_cycle()`, `categories_parent_id_fkey`). Duplicate slug → `CONFLICT` (`23505`), missing parent → `NOT_FOUND` (`23503`). Invalidates `categories`. |
| `updateCategory(id, data)` | UUID + `Partial<CategoryInput>` | `{ categoryId }` | Rename / re-slug / re-parent / reorder. Same Postgres error mapping. Invalidates `categories`. |
| `deleteCategory(id, moveToCategoryId?)` | UUID + optional UUID | `{ categoryId }` | Hard delete (no soft-delete column). Refuses while direct sub-categories exist (`CONFLICT`). Counts every product referencing the category (soft-deleted rows included, because the FKs still point at them). Products > 0 and no target → `CONFLICT` with "This category has products. Please select a category to move them to."; with a target, products move first (`category_id` + `sub_category_id = null` for top-level → top-level; `sub_category_id` for sub → sibling sub-category of the same parent), then the row is deleted. If the delete step fails, the moved products are restored. Invalidates `categories`, `products`, `admin-products`. |

The move + delete pair cannot share a database transaction through PostgREST
without an RPC/migration; the compensating restore is the safety net.

---

## 5. Staff enquiry actions (`src/features/enquiries/actions.ts`)

#### `updateEnquiryStatus(enquiryId, status)`

- **Result:** `ActionResult<{ status: string }>`.
- Calls `requireStaff()`; Zod validates `enquiryId` (UUID) and `status`
  (`new` | `contacted` | `closed`); updates `enquiries.status`.
- `NOT_FOUND` when no row matches; the DB trigger writes the attributed audit
  row inside the same transaction. Invalidates `admin-enquiries`.

#### `deleteEnquiry(id)`

- **Result:** `{ success: true } | { success: false; error: string }`
  (`DeleteEnquiryResult`).
- Calls `requireStaff()`; Zod `z.uuid()` validates `id`; deletes the row via the
  **session client** (`createSupabaseServerClient`), never the service role —
  `enquiries_staff_delete` RLS (`is_staff()`) + the DELETE table grant are the
  backstop. `.select("id")` confirms a row was actually removed.
- Returns `{ success: false, error: "Invalid enquiry." }` on a bad id,
  `"The enquiry could not be deleted."` on a DB/RLS refusal, `"Enquiry not
  found."` when nothing matched. Only a confirmed delete returns success and
  invalidates `admin-enquiries` + `enquiries`.
- Public `submitEnquiry` / `insert_enquiry()` untouched (the only inbound path;
  there is no admin create action).

#### `getEnquiries()`

- **Result:** `ActionResult<AdminEnquiry[]>`.
- Staff-gated read adapter for the admin dashboard: calls `requireStaff()`,
  then returns `listAdminEnquiries({})` (row output is Zod-validated in
  `src/features/enquiries/queries.ts`). Recorded in `docs/DECISIONS.md`
  (Phase 3.4).

---

## 6. Staff settings action (`src/features/settings/actions.ts`)

#### `updateSiteSettings(input: SiteSettingsInput)`

- **Result:** `ActionResult<null>`.
- Calls `requireStaff()`; Zod validates the single `site_settings` row fields
  (`address`, `phone`, `email`, `hours`, `whatsapp` — each optional, nullable
  bounded strings; email format/254).
- Updates the row with `id = 1` (update-only; the row is seeded by migration).
  `NOT_FOUND` when the row is missing; `VALIDATION` with field errors; writes
  are attributed by the redacted audit trigger. Invalidates `settings`.

---

## 7. Route handlers (`src/app/api/**`)

### `POST /api/brevo-webhook` — `src/app/api/brevo-webhook/route.ts`

Brevo webhooks are not signed, so the handler layers:

1. **IP allowlist** (`BREVO_WEBHOOK_IPS`, canonical dotted-quad IPv4 or CIDR;
   the first `x-forwarded-for` hop is trusted — deployment proxy must
   overwrite it). Fails closed in production when unset. Rejected → `401`.
   Local development (no proxy header) is allowed.
2. **Constant-time bearer token** (`Authorization: Bearer <BREVO_WEBHOOK_SECRET>`,
   SHA-256 digest comparison). Missing secret or mismatch → `401`.
3. **Payload validation** (`event`, optional `email`, `message-id`,
   `X-Mailin-custom`, `ts_epoch`). Unreadable/invalid → `200` ack (no retry
   storm).

Mapping: the `X-Mailin-custom` header carries the enquiry UUID; unknown/invalid
ids, unknown events and unknown enquiries return `200` ack. Tracked events
map to `enquiries.email_status`: `request`/`sent` → `sent`,
`delivered` → `delivered`, `hard_bounce`/`soft_bounce`/`blocked` → `bounced`,
`spam`/`complaint` → `spam_reported`, `open`/`opened`/`click`/`clicked` →
`engaged`. Updates are idempotent and monotonic (a status equal or further
along the lifecycle is skipped; equal terminal ranks keep the first event). If
the payload names a recipient `email`, it must match the visitor email or the
business inbox (`site_settings.email`), otherwise acked without a status
change. Every accepted event writes a redacted audit row via the
`record_enquiry_event` RPC (service-role client). Transient database errors →
`500` so Brevo retries.

---

## 8. Server-only query modules (not server actions)

Public catalogue reads use the publishable client and are cached with
`unstable_cache`; they return empty results when Supabase is unconfigured.

| Module | Exports | Notes |
|---|---|---|
| `src/features/categories/queries.ts` | `getCategories()` → `Category[]`; `listCategoriesWithChildren()` → `CategoryTree[]`; `getCategoryUsage()` → `Record<string, CategoryUsage>` | Order by `sort_order`; cache tag `categories`; two levels max (top-level + children). `getCategoryUsage()` is staff-only (re-checks `requireStaff()`, session client + RLS, uncached): per-category `productCount` (soft-deleted products included) and `childCount`, used by the delete confirmation. |
| `src/features/products/queries.ts` | `getProducts(options?: { categorySlug?: string; featured?: boolean; limit?: number })` → `Product[]`; `getProductBySlug(slug)` → `Product | null`; `getFeaturedProducts(limit = 6)`; `listRelatedProducts(categoryId, excludeId, limit = 4)`; `getProductNames()`; `listPublishedSlugs()`; `getAdminProducts()` → `Product[]`; `getAdminProduct(productId)` → `Product | null` | Limit 1–50 (default 50) for `getProducts`; related limit 1–12; cache tags `products` and `categories`. `getProductNames()` feeds the Contact form dropdown; `listPublishedSlugs()` feeds `generateStaticParams`. `getAdminProducts()` / `getAdminProduct()` are staff-only (re-check `requireStaff()`, session client + RLS): drafts included, soft-deleted rows excluded, uncached. The admin dashboard Total products and Drafts counts derive from `getAdminProducts()` (Published stays `listPublishedSlugs().length`). |
| `src/features/enquiries/queries.ts` | `listAdminEnquiries(options: { status?: EnquiryStatus; limit?: number })` → `AdminEnquiry[]` | Staff-only: re-checks `requireStaff()` itself, reads under the session client (RLS backstop), newest first, Zod-validates every row, returns `[]` on refusal/failure. |
| `src/features/settings/queries.ts` | `getSiteSettings()` → `SiteSettings | null` | Public read of `site_settings` row `id = 1`; cache tag `settings`; returns `null` when unconfigured/unreadable so the UI falls back to `src/config/site.ts`. |

Types live in each feature's `types.ts`; Zod contracts in `schemas.ts`.

---

## 9. Known open items (tracked in `docs/TASKS.md`)

- Rate limiting on the auth actions is in-memory and per-process; a shared
  store is required before production scale-up. Public `submitEnquiry` has
  the database dual-key trigger plus a honeypot but no per-IP limiter or
  Turnstile check in code yet.
- Bootstrap credentials live in the gitignored, untracked
  `docs/ADMIN-CREDENTIALS.md`; rotate the password and remove the file after
  first login.
- No authentication audit trail for sign-in events; no automated guard/RLS
  test scripts exist in `package.json`. The live Supabase RLS state should be
  confirmed in the dashboard by the owner (repo migrations are the source of
  truth for the intended policies).
