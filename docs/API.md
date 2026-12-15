# docs/API.md: China Furniture Center API reference

Owner: backend agent (AGENTS.md Section 14). This is the contract for the catalogue, the admin panel and transactional email.

Status: **design, not implemented.** No server actions or route handlers exist yet. Keep this file and `docs/DATABASE.md` in sync with every change.

---

## 1. Conventions

- **Server Actions** are used for app mutations: enquiry submission, staff login/logout, product and category changes, enquiry status changes and settings updates.
- **Route Handlers** are used only for multipart uploads and the health check. Brevo is called from server code, never from the browser.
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

**Input (Zod):**

```ts
const enquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  message: z.string().trim().min(1).max(3000),
  productId: z.string().uuid().optional(),
  website: z.string().max(0).optional(), // honeypot; must stay empty
  turnstileToken: z.string().optional(),
});
```

**Result:** `ActionResult<{ enquiryId: string }>`

**Sequence:**

1. Rate limit by IP (for example 5 submissions per 10 minutes) and check the honeypot.
2. Verify Turnstile server-side when it is enabled.
3. Validate the input and confirm the product is published when `productId` is present.
4. Insert the enquiry with `status = 'new'`.
5. Call `sendEnquiryEmails(enquiry)` inside a defensive `try/catch`.
6. Revalidate the admin enquiry tag.
7. Return `{ ok: true, data: { enquiryId } }`; the page redirects to `/enquiry/confirmation`.

**Errors:** `VALIDATION`, `RATE_LIMITED`, `CAPTCHA_FAILED`, `NOT_FOUND` (unknown product), `INTERNAL`.

The action never returns the submitted name, phone, email or message in the response.

---

## 4. Auth actions

### `signIn`

**Location:** `src/server/auth/actions.ts`
**Input:** `{ email: string; password: string }`
**Result:** `ActionResult<{ redirectTo: string }>`

- Calls Supabase Auth with the server client.
- One generic message for every failure mode; no account enumeration.
- On success, redirects to `/admin` (or a safe `next` path).
- Never logs the password or the full email.

### `signOut`

**Location:** `src/server/auth/actions.ts`
**Input:** none
**Result:** `ActionResult<null>`

- Clears the Supabase session and redirects to `/admin/login`.

Middleware refreshes sessions and redirects unauthenticated `/admin/*` requests to `/admin/login`. Every admin action still calls `requireStaff()`.

---

## 5. Product actions

**Location:** `src/features/products/actions.ts`
**Authorisation:** `requireStaff()` for all; soft delete is staff.

### `createProduct`

**Input:**

```ts
const productInputSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  categoryId: z.string().uuid(),
  subcategoryId: z.string().uuid().optional(),
  shortDescription: z.string().trim().min(1).max(280),
  description: z.string().trim().min(1).max(10_000),
  priceOnRequest: z.boolean(),
  price: z.number().nonnegative().optional(),
  offerPrice: z.number().positive().optional(),
  availability: z.enum(["in_stock", "made_to_order", "out_of_stock"]),
  featured: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("draft"),
  dimensions: z.string().trim().max(200).optional(),
  material: z.string().trim().max(200).optional(),
  colour: z.string().trim().max(120).optional(),
  seatingCapacity: z.string().trim().max(80).optional(),
  finish: z.string().trim().max(120).optional(),
  images: z.array(z.object({
    storagePath: z.string().min(1),
    altText: z.string().trim().min(1).max(200),
    isCover: z.boolean().default(false),
  })).max(8),
});
```

**Result:** `ActionResult<{ productId: string; slug: string }>`

**Rules:**

- `priceOnRequest = true` requires `price` and `offerPrice` to be absent.
- `offerPrice` must be lower than `price`.
- `status = 'published'` requires at least one image.
- Slug is unique among non-deleted products.
- Product, images, cover flag and audit entry are written in one RPC/transaction.
- Revalidates `products`, `product:<slug>`, `categories`, `admin-products`.

**Errors:** `VALIDATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND` (category), `CONFLICT` (slug), `INTERNAL`.

### `updateProduct`

Same input shape plus `productId`. Cannot change a soft-deleted product. Publishing sets `published_at` once; unpublishing keeps the original timestamp for history. Revalidates the old and new slug tags.

### `deleteProduct`

**Input:** `{ productId: string }`
**Result:** `ActionResult<null>`

- Sets `status = 'draft'`, `deleted_at = now()` and removes the product from public queries.
- Never deletes the row; enquiries keep their reference.
- Removes product images through the storage flow after the database write (or marks them for cleanup).
- Writes an audit entry.

### `setProductStatus`

**Input:** `{ productId: string; status: "draft" | "published" }`
**Result:** `ActionResult<{ status: string }>`

- Publishing requires at least one image.
- Revalidates public product tags.

### `toggleFeatured`

**Input:** `{ productId: string; featured: boolean }`
**Result:** `ActionResult<{ featured: boolean }>`

- Used by the Products List and Add/Edit screen.

### `bulkDeleteProducts`

**Input:** `{ productIds: string[] }` (1–50)
**Result:** `ActionResult<{ deleted: number }>`

- Soft-deletes only; the confirm dialog names the count and asks for confirmation.
- Writes one audit entry per product.

### `removeProductImage`

**Input:** `{ imageId: string }`
**Result:** `ActionResult<null>`

- Deletes the image row and the storage object after the staff check.
- If it was the cover, the first remaining image becomes the cover.

---

## 6. Category actions

**Location:** `src/features/categories/actions.ts`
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

### `updateEnquiryStatus`

**Input:** `{ enquiryId: string; status: "new" | "contacted" | "closed" }`
**Result:** `ActionResult<{ status: string }>`

- Writes the status and an audit entry in one transaction.
- Revalidates the admin enquiry list.
- Does not send an automatic customer email; staff contact the visitor directly.

No action exposes an enquiry list publicly. Admin reads go through `features/enquiries/queries.ts` with the staff session.

---

## 8. Settings action

**Location:** `src/features/settings/actions.ts`
**Authorisation:** `requireOwner()` (or `requireStaff()` if the owner later allows admins to edit).

**Live table (2026-12-15):** `site_settings` — single row, integer `id = 1`, typed columns `address`, `phone`, `email`, `hours`, `whatsapp`. RLS: public select ("Public can read site settings"), staff update only ("Staff can modify site settings", `for update`); authenticated has no INSERT/DELETE grants. See `docs/DATABASE.md` §1b.

### `updateSiteSettings`

**Input:**

```ts
const settingsSchema = z.object({
  whatsappNumber: z.string().trim().max(30).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional(),
  openingHours: z.string().trim().max(500).optional(),
});
```

**Result:** `ActionResult<null>`

- Updates the single `site_settings` row, sets `updated_by` and writes an audit entry.
- Revalidates `settings` so the footer and Contact page refresh.
- Empty values remain empty; the UI renders the bracketed placeholders from `src/config/site.ts`.

---

## 9. Route handlers

### `POST /api/admin/uploads/product-image`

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

**Purpose:** uptime and deployment check.
**Auth:** none.
**Response:** `200 { ok: true, data: { status: "ok", database: "ok" } }`.

- Does not expose versions, environment names or connection strings.
- Returns `503` with `{ ok: false, error: { code: "INTERNAL", message: "Unavailable" } }` when the database check fails.

---

## 10. Brevo email interface

**Location:** `src/server/notifications/` (provider-agnostic) and `src/server/email/brevo.ts` (transport).

```ts
type EnquiryEmail = {
  enquiryId: string;
  productName?: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  submittedAt: string;
};

async function sendEnquiryEmails(enquiry: EnquiryEmail): Promise<void>;
```

**Behaviour:**

1. Send the admin notification to the business inbox in `site_settings.email` (fallback to the configured business address), from the verified Brevo sender.
2. If `enquiry.email` exists, send the customer confirmation.
3. Each message uses the verified Brevo sender and a reply-to mailbox.
4. Log only a correlation id, template name and provider status code on failure. Never log the message body, email address or phone number.
5. Never throw to the caller; the enquiry is already persisted.

**Brevo call:** `POST https://api.brevo.com/v3/smtp/email` with `api-key` and JSON. The API key comes from `BREVO_API_KEY` through `src/lib/env.ts`, never from a component or a client bundle.

**Templates:** `admin-enquiry` and `customer-enquiry-confirmation`, each with an HTML and a plain-text version. Inline CSS only; no tracking pixel; no marketing footer.

---

## 11. Server-only queries

These are functions in `features/*/queries.ts`, not public API routes. They use the Supabase server client and return typed data.

| Function | Consumer | Notes |
|---|---|---|
| `listPublishedProducts(filters)` | Collections | category, sub-category, search, price, availability, sort, pagination |
| `getProductBySlug(slug)` | Product Detail | published, not deleted; includes images ordered by `sort_order` |
| `listFeaturedProducts(limit)` | Home | published, featured, newest first |
| `listRelatedProducts(productId, categoryId, limit)` | Product Detail | same category, published, exclude current |
| `listCategoriesWithChildren()` | Home, Collections, admin forms | sorted by `sort_order` |
| `getSiteSettings()` | Footer, Contact, Home | single row; public fields only |
| `listAdminProducts(filters)` | Products List | staff only; drafts and soft-deleted rows included |
| `getAdminProduct(id)` | Add/Edit Product | staff only |
| `listAdminEnquiries(filters)` | Enquiries | staff only; paginated |
| `countDashboardStats()` | Dashboard | published, drafts, new enquiries |

All admin queries call `requireStaff()` before reading. RLS is the second line of defence, not the first.

---

## 12. Rate limits

| Surface | Proposed limit | Storage |
|---|---|---|
| Public enquiry action | 5 per 10 minutes per IP, plus a global backstop | Server-side limiter; edge rate limiting where available |
| Public enquiry action (DB backstop, live 2026-12-15) | 5 per 10 minutes per canonical contact key | `check_enquiry_rate_limit()` trigger on `enquiries` — `contact_key` = last 9 phone digits (`+254`/leading-0 variants unify), one advisory lock on exactly that key; rejects junk contacts (<7 digits); raises `P0001` with a friendly message; email (3–254, format) and phone (7–30) checks at the DB. No IP storage |
| Admin login | 5 failed attempts per 10 minutes per IP | Supabase Auth + server-side guard |
| Upload route | 20 uploads per 10 minutes per staff user | Server-side limiter |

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
| `submitEnquiry` | Not implemented |
| `signIn` / `signOut` | Not implemented |
| Product actions | Not implemented |
| Category actions | Not implemented |
| Enquiry status action | Not implemented |
| Settings action | Not implemented |
| Upload route | Not implemented |
| Health route | Not implemented |
| Brevo notification service | Not implemented |

The frontend may build against typed mocks in `src/features/<domain>/mocks.ts` until the backend delivers the real signatures. Any breaking contract change is announced in `docs/TASKS.md` first.
