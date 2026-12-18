# INTEGRATIONS.md: Third-party services

Every external service the system uses: purpose, plan, limits, environment variables, setup notes and the trap to avoid. Limits were checked in November 2026 and change often; re-verify before launch.

All secrets live in environment variables. `.env.example` lists names and placeholders only. Never commit a value or paste a key into a component, a log or a document.

---

## 1. Vercel (hosting)

- **Purpose:** hosts the Next.js app: public catalogue, private admin panel, Server Actions and the upload route handler.
- **Plan:** Hobby for development and previews only. **Production requires Pro** (about $20 per seat per month); Vercel's fair-use rules limit Hobby to non-commercial personal use.
- **Setup:** connect the GitHub repository, add environment variables per environment, add the production domain, enable preview deployments.
- **Trap:** running the live business site on Hobby breaks the terms of service. Keep preview and production variables separate.
- **Build settings:** `pnpm build`, Node version pinned to the project's supported LTS, no custom output directory.

---

## 2. Supabase (database, auth and storage)

- **Purpose:** the whole backend: PostgreSQL for categories, products, images, enquiries, staff records and settings; Row Level Security for access control; Auth for staff login; Storage for product photography.
- **Plan:** Free for development (500 MB database, 1 GB storage, 5 GB bandwidth, **pauses after 7 days of inactivity**, no daily backups). **Production on Pro** (about $25 per month) for no pausing, daily backups and a larger database.
- **Projects:** `china-furniture-center-dev` and `china-furniture-center-prod`, never shared.

### 2.1 Postgres and RLS

- Schema changes are timestamped SQL migrations in `supabase/migrations/`, applied with the Supabase CLI. Never edit an applied migration or change the database by hand.
- RLS is enabled on every table, default deny. Anonymous visitors may read published products and categories, and insert an enquiry; they may not read drafts, enquiries, staff records, settings writes or audit rows.
- Helper functions `is_staff()` and `is_owner()` are `security definer` with a pinned `search_path`. Policies use them instead of recursive table reads.
- The full table design, constraints and policy matrix are in `docs/DATABASE.md`.

### 2.2 Auth

- Staff-only, email + password, invite-only. Public sign-up is disabled.
- Staff are created by the owner in Supabase Auth and mapped to an `admin_users` row. There is no self-service registration.
- Admin auth is password-only. TOTP/AAL2 is disabled and not required for staff login.
- The app uses the anon/publishable key plus the staff session; the service-role key is not required for normal catalogue operations. If it is ever used for an administrative task, it stays in `src/server/**` and never reaches the browser.
- Middleware refreshes the session. Every server action and route handler checks auth itself through `requireStaff()` / `requireOwner()`.

### 2.3 Storage (product images)

This project uses **Supabase Storage** for all product photography. It is the only media provider.

- **Bucket:** `product-images`.
- **Visibility:** public read; writes restricted to authenticated staff through RLS policies on `storage.objects`.
- **Path convention:** `products/<product-id>/<uuid>.<ext>`.
- **Limits:** 8 MB per file; MIME types `image/jpeg`, `image/png`, `image/webp`; validate the file signature server-side, not only the browser's declared type.
- **Access:** public object URLs for product cards and galleries; no signed URLs needed because the images are intentionally public. Uploads go through `POST /api/admin/uploads/product-image`, which checks the staff session before writing.
- **Cleanup:** deleting a product soft-deletes the row and removes its images through the same server-side flow; orphaned objects are reported by a periodic check, not deleted blindly.
- **Performance:** serve through `next/image` with fixed 4:5 ratios and correct `sizes`. Supabase's image transformation is an optional paid feature; do not depend on it at launch.

### 2.4 Supabase environment variables

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Publishable/anon key; safe in the browser because RLS enforces access |

No service-role key is required in `.env.example` for v1. If one is added later, it is server-only and recorded in `docs/DECISIONS.md`.

---

## 3. Brevo API (transactional email)

### 3.1 Purpose

Brevo sends the two transactional messages created by the enquiry flow:

1. **Admin notification** to the business inbox: product (if any), visitor name, phone, email, message and submission time.
2. **Customer confirmation** to the visitor when an email address was supplied: a short thank-you, a copy of the message and the showroom contact details.

Brevo is not used for marketing campaigns, newsletters or bulk mail.

### 3.2 How the integration works

- **Endpoint:** `POST https://api.brevo.com/v3/smtp/email`.
- **Headers:** `api-key: <BREVO_API_KEY>`, `content-type: application/json`, `accept: application/json`.
- **Payload shape:** `sender` (verified business sender), `to`, `replyTo`, `subject`, `htmlContent`, `textContent` and optional `tags` such as `enquiry-admin` or `enquiry-customer`.
- **Code location:** `src/server/email/brevo.ts` (transport) and `src/server/email/templates/` (HTML and text templates). Features call a provider-agnostic interface in `src/server/notifications`, never Brevo directly.
- **No SDK:** the integration uses native `fetch`, so there is no extra dependency to maintain.
- **Sender:** the verified business address held in `src/config/site.ts`; the reply-to is the same mailbox so customer replies reach staff. Do not hard-code an address in a component.

### 3.3 Send sequence and failure policy

1. Validate the enquiry and insert the row first.
2. Send the admin notification.
3. Send the customer confirmation when an email exists.
4. Each send is wrapped in `try/catch`. A failure is logged with the message id and error code **without** the body, email address or phone number, and the enquiry still succeeds.
5. The success screen does not claim that an email was delivered; it says the enquiry was received.

Never send email before the database write, and never let a mail failure turn a valid enquiry into an error page.

### 3.4 Setup

- Verify a sending domain or sender in Brevo.
- Add SPF, DKIM and DMARC records where the domain's DNS is managed.
- Set the business reply-to mailbox.
- Test both messages to a controlled inbox before launch.
- Keep the API key server-only. Rotate it if it is ever exposed.

### 3.5 Limits

- **Free:** 300 emails per day (checked November 2026). Enough for launch; watch the daily cap during busy periods.
- Re-verify the current plan, limits and API version before launch.

### 3.6 Environment variable

| Variable | Scope | Notes |
|---|---|---|
| `BREVO_API_KEY` | server | Never in a `NEXT_PUBLIC_` variable, never logged |

---

## 4. Cloudflare (DNS and optional bot protection)

- **DNS:** free plan; manage the domain's records, SSL mode Full (strict) and HTTPS.
- **Turnstile (optional):** can protect the public enquiry form. The server must verify the token; a client-only check is not enough. When enabled, add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to `.env.example` and `src/lib/env.ts`.
- **Single media provider.** Product images live in Supabase Storage. Do not add a second object-storage bucket or a separate CDN for them.
- **Web Analytics:** optional and cookie-free; add consent handling before any analytics that sets cookies.

---

## 5. Stitch MCP (design reference)

- **Purpose:** lets the frontend agent read approved Stitch screens instead of guessing.
- **Safer workflow:** export each approved screen once and commit it under `docs/design/<screen>/` (`desktop.png`, `mobile.png`, optional `code.html`). The HTML is a structural reference only; rebuild it with project components and tokens, never paste it in.
- **Env (local only):** `STITCH_API_KEY`; never used by the app and never committed.

---

## 6. GitHub

- Repository, pull requests, Dependabot and secret scanning.
- Optional GitHub Actions for `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test` and `pnpm build`.
- Never commit `.env*` files other than `.env.example`.

---

## 7. Maps

- Showroom location: a plain map embed with no API key, or Leaflet with OpenStreetMap.
- Do not use the Google Maps JavaScript API; it requires billing and an API key.
- The address remains a bracketed placeholder until the owner supplies it.

---

## 8. Environment variables

Defined in `src/lib/env.ts` and validated with Zod at startup. A missing required variable fails with a clear message, not a runtime surprise.

| Variable | Scope | Required | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | yes | Supabase anon/publishable key (RLS-protected) |
| `BREVO_API_KEY` | server | yes | Brevo transactional email |
| `NEXT_PUBLIC_APP_URL` | public | yes | Canonical site URL and links in emails |
| `SENTRY_DSN` | server | no | Sentry ingest DSN for the Node.js/Edge SDKs |
| `NEXT_PUBLIC_SENTRY_DSN` | public | no | Sentry DSN for the browser SDK (public by design) |

When Turnstile is enabled, add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. The sender address is business data from `src/config/site.ts`, not an environment secret.

---

## 9. Services intentionally not used

| Service | Why not |
|---|---|
| Second object-storage provider | Supabase Storage covers public product images; one provider is simpler |
| Payment provider | The site is a catalogue; it never takes payment |
| Customer accounts | Visitors enquire as guests; there is no customer login |
| SMS / WhatsApp Business API | Click-to-chat links are free and enough for enquiries |
| ORM | Supabase SQL migrations and the Supabase client are the single data path |
| Zoho Mail or a second mail provider | Staff mailboxes can be arranged separately; the app only sends through Brevo |

---

## 10. Setup checklist per environment

- [ ] Supabase project created; public sign-up disabled; staff user invited.
- [ ] `product-images` bucket created; public read and staff write policies applied.
- [ ] Migrations applied; RLS tests pass.
- [ ] Brevo sender/domain verified; SPF, DKIM and DMARC configured.
- [ ] `.env.example` copied to the local environment; real values never committed.
- [ ] Vercel environment variables added for preview and production.
- [ ] Test enquiry sends both emails and appears in the admin list.
- [ ] Upload accepts JPEG/PNG/WebP under 8 MB and rejects other types.
- [ ] Sentry DSNs set for preview and production; a test error verified in the Sentry dashboard.

---

## 11. Sentry (error monitoring)

- **Purpose:** catch and report runtime errors and sampled traces from the browser, the Node.js server runtime and the Edge runtime (the Next.js proxy).
- **SDK:** `@sentry/nextjs` v11 (App Router, Turbopack). Config lives in `src/instrumentation.ts`, `src/instrumentation-client.ts`, `src/sentry.server.config.ts` and `src/sentry.edge.config.ts`; `next.config.ts` wraps the config with `withSentryConfig` (additive edit — headers, `images.remotePatterns` and Turbopack rules are untouched).
- **Sampling:** `tracesSampleRate: 0.1` on every runtime (owner decision, Phase 11c).
- **Root errors:** `src/app/global-error.tsx` reports render crashes that escape the root layout, then shows a branded fallback (ivory, charcoal, brand-red retry).
- **Source maps:** upload is deliberately disabled (`sourcemaps.upload: false`, `injectDebugIds: false` in `next.config.ts`). Enabling it later is a CI-only step: `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` must exist only in CI secrets — never in this repository, in any `NEXT_PUBLIC_` variable or in a committed file.
- **Privacy:** Sentry events can include request context. Never pass personal data (names, phones, emails, message bodies) to `Sentry.captureException`/`captureMessage`; the enquiry pipeline keeps its "no personal data in logs" rule and relies on the SDK's built-in sensitive-key filtering.
