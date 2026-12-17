# ARCHITECTURE.md: China Furniture Center

How the system is built, how data moves and why. Read this before any work (AGENTS.md Section 1). Approved libraries are in `docs/STACK.md`; third-party services are in `INTEGRATIONS.md`.

Status: **v2.0, aligned with the enquiry-led furniture brief.** This document describes the target architecture. Only the Next.js scaffold and the design tokens exist today; implementation progress is tracked in `docs/TASKS.md`.

---

## 1. Product shape

**China Furniture Center** is the online home of **Foshan Furniture Industry Limited**, founded in 2012 in Mombasa, Kenya. It is an editorial, enquiry-led catalogue, not an online shop.

- **Public screens (6):** Home, Collections, Product Detail, About, Contact, Enquiry Confirmation.
- **Admin screens (7):** Login, Dashboard, Products List, Add/Edit Product, Categories, Enquiries, Settings.
- **No** cart, checkout, payment gateway or customer account. Visitors browse, open a piece and enquire by WhatsApp or the form.
- **One** accent colour (brand red), one logo (the circular FOSHAN mark) and one type pairing (Cormorant Garamond + Inter) across every screen.

The screen specifications and order are in `DESIGN.md`. The task board is `docs/TASKS.md`.

---

## 2. System at a glance

```
                         Cloudflare (DNS; optional Turnstile)
                                        |
             Browser (public catalogue + private admin panel)
                                        |
                          Vercel (Next.js App Router)
        ┌───────────────────────────────┼───────────────────────────────┐
        │ Server Components             │ Server Actions                │
        │ render + read data            │ mutations, validation         │
        │                               │ Route Handlers (uploads,      │
        │                               │ health)                       │
        └───────────────┬───────────────┴───────────────┬───────────────┘
                        │                               │
                    Supabase                         Brevo API
        Postgres + Row Level Security        transactional email
        Auth (staff only)                    (admin notification +
        Storage (product images)              customer confirmation)
```

There is no separate always-on backend server. Application code runs as serverless functions inside Next.js on Vercel, with Supabase providing the database, staff authentication, file storage and access rules.

---

## 3. Languages and runtimes

| Layer | Language / runtime |
|---|---|
| Frontend and backend application code | TypeScript (strict) |
| UI | React 19 via Next.js 16 App Router, Tailwind CSS |
| Database, migrations, RLS policies | SQL (PostgreSQL, PL/pgSQL where needed) |
| Email | TypeScript calling the Brevo HTTP API |
| Config and docs | JSON, Markdown |

No separate ORM, Express/Python/PHP service or second database. The Supabase client is the data access layer.

---

## 4. Rendering and caching

| Area | Strategy |
|---|---|
| Home | Server Component; static shell with tag-based revalidation for featured pieces and categories |
| Collections | Server Component; filters and sort read from URL search params; server-side pagination; no full catalogue in the client |
| Product Detail | Server Component; `generateStaticParams` for published slugs; revalidated when the product, its images or its category changes |
| About, Contact | Server Components; static content plus the enquiry form |
| Enquiry Confirmation | Static thank-you state, `noindex`; no personal data in the URL |
| Admin panel | Dynamic, never cached, `noindex`; protected by middleware and server-side guards |
| Enquiry form | Server Action; no cached personal data; rate limited and validated |

Revalidation tags: `products`, `product:<slug>`, `categories`, `settings`, `enquiries`, `admin-products`. A successful mutation revalidates the tags it affects.

All images use `next/image` with fixed 4:5 product ratios, correct `sizes` and `priority` only for the first hero or gallery image. Supabase Storage hostnames are declared in `next.config.ts` `images.remotePatterns` when the storage project exists.

---

## 5. Repository and module boundaries

```
/
├─ AGENTS.md  DESIGN.md  README.md  ARCHITECTURE.md  INTEGRATIONS.md  opencode.json
├─ .env.example
├─ docs/
│  ├─ STACK.md  DATABASE.md  API.md  DECISIONS.md  TASKS.md
│  └─ design/                    # exported Stitch screens (reference images)
├─ supabase/
│  ├─ migrations/                # timestamped SQL, append-only
│  ├─ tests/                     # RLS and function tests
│  ├─ seed.sql                   # clearly fake sample data
│  └─ config.toml
├─ public/
│  └─ brand/foshan_logo_mark_transparent.png
├─ src/
│  ├─ app/
│  │  ├─ (public)/               # public navbar + footer
│  │  │  ├─ page.tsx             # Home
│  │  │  ├─ collections/
│  │  │  ├─ products/[slug]/
│  │  │  ├─ about/  contact/
│  │  │  └─ enquiry/confirmation/
│  │  ├─ (admin)/admin/          # admin shell (logo + sidebar)
│  │  │  ├─ login/  products/  categories/  enquiries/  settings/
│  │  ├─ api/                    # uploads, health
│  │  ├─ layout.tsx  not-found.tsx  globals.css  sitemap.ts  robots.ts
│  ├─ components/
│  │  ├─ ui/                     # shadcn primitives, themed with tokens
│  │  ├─ layout/                 # site-header, site-footer, admin-shell
│  │  └─ shared/                 # product-card, section-header, empty-state
│  ├─ features/
│  │  ├─ products/   categories/  enquiries/  settings/  notifications/
│  │  │  ├─ components/          # frontend-owned feature UI
│  │  │  ├─ actions.ts           # server actions
│  │  │  ├─ queries.ts           # server-only reads
│  │  │  ├─ schemas.ts           # Zod contract
│  │  │  ├─ types.ts
│  │  │  └─ mocks.ts             # typed mock adapter until the backend exists
│  ├─ server/                    # auth guards, Supabase clients, email provider
│  ├─ lib/                       # env, formatting, constants, utils
│  ├─ config/                    # site.ts, nav.ts
│  ├─ hooks/
│  └─ types/                     # generated database.ts and shared types
└─ tests/                        # Playwright end to end
```

Rules: feature-first domain code; one component per file in `PascalCase`; files in `kebab-case`; `@/` aliases `src/`; server-only modules import `server-only`; no barrel files except an agreed feature public API; no new top-level folder without approval and a `docs/DECISIONS.md` entry.

Public layout and admin layout are built once and shared. Pages do not copy the navbar, footer or sidebar.

---

## 6. Data access and mutations

**Reads.** Server Components call `features/<domain>/queries.ts`. Queries use the Supabase server client and rely on RLS. The browser never calls Supabase directly and never receives a service-role key.

**Mutations.** A client interaction calls a Server Action in `features/<domain>/actions.ts`. The action:

1. Authenticates and authorises through one central guard (`requireStaff()` or `requireOwner()` in `src/server/auth`).
2. Validates input with the feature's Zod schema.
3. Writes through the Supabase server client, using a Postgres function/RPC for multi-step writes so they run in one transaction.
4. Writes the audit entry for sensitive changes.
5. Revalidates affected tags.
6. Returns `{ ok: true, data } | { ok: false, error: { code, message, fieldErrors? } }`.

Raw errors, stack traces and database messages never reach the UI.

**Until the backend exists.** Frontend work may use `src/features/<domain>/mocks.ts` with the same signatures as the real `queries.ts` functions. Each mock is marked `// MOCK: remove when backend ready`. The backend swaps the implementation without changing the UI.

---

## 7. Public enquiry flow

1. The visitor submits the Contact form, or a Product Detail enquiry with the product prefilled.
2. The client validates for speed; the Server Action validates again with Zod. The action also checks a honeypot field and a rate limit, and verifies Cloudflare Turnstile when it is enabled.
3. The enquiry row is inserted with status `new`. The product reference is nullable, so a general contact enquiry is valid.
4. The server sends two Brevo messages: an admin notification to the business inbox and a confirmation to the customer when an email address was supplied. Both sit inside a defensive `try/catch`; a mail failure is logged without personal data and **never** fails the enquiry.
5. The action revalidates the admin enquiry tag and redirects to `/enquiry/confirmation`. The confirmation page contains no name, phone, email or message.
6. Staff read and update the enquiry in `/admin/enquiries` (New, Contacted, Closed). Enquiries are never hard-deleted.

Phone-only enquiries still succeed; no customer email is invented or required.

---

## 8. Product image flow

1. An authenticated staff member selects images in Add/Edit Product. The browser checks type and size for fast feedback.
2. The browser sends `multipart/form-data` to `POST /api/admin/uploads/product-image`.
3. The route handler checks the Supabase session and staff role, then validates MIME type, file size (max 8 MB) and the file signature. JPEG, PNG and WebP only.
4. The file is uploaded to the public `product-images` bucket under `products/<product-id>/<uuid>.<ext>`. The object path, alt text, sort order and cover flag are saved with the product.
5. The product, its images and the audit entry are written in one Postgres transaction/RPC.
6. The public site reads the public object URL and serves it through `next/image`. The bucket allows public reads and staff-only writes; the catalogue collects no customer files.

Direct browser-to-bucket uploads with signed URLs are deliberately not used in v1: the catalogue is small, and routing uploads through one validated endpoint keeps the storage policy simple. If volume grows, add signed uploads behind the same server-side permission check.

---

## 9. Authentication and access

**Staff only.**

- Supabase Auth, email + password, invite-only. Public sign-up is disabled.
- An `admin_users` row maps the Supabase auth user to a display name, role (`owner` or `admin`) and active flag. The role is read from the database, not trusted from the client.
- Admin auth is password-only. TOTP/AAL2 is disabled and not required for staff login. Sessions are refreshed by middleware; every server action and route handler checks auth again through `requireStaff()`.
- Middleware redirects unauthenticated `/admin/*` requests to `/admin/login`. Middleware is a convenience, never the only gate.
- Deactivating a staff member sets `is_active = false` and revokes access; audit history stays.
- There are no customer accounts and no public profile area.

RLS is default deny. Helper functions `is_staff()` and `is_owner()` are `security definer` functions with a pinned `search_path`, so policies can check the caller without recursive policy lookups.

---

## 10. Security layers

1. Supabase RLS on every table, default deny; explicit policies for anonymous visitors and staff.
2. Zod validation at every boundary: forms, server actions, route handlers, environment variables and third-party responses.
3. Rate limiting on the public enquiry action; Turnstile verification when enabled. No raw SQL string concatenation.
4. Staff-only storage writes; upload type, size and signature validation server-side.
5. Service-role key, if ever required, is server-only and never exposed through a `NEXT_PUBLIC_` variable. The default client uses the anon key plus the staff session.
6. Security headers (CSP, frame, referrer, permissions policy) in `next.config.*` after approval.
7. Audit log for product publish/unpublish/delete, category changes, settings changes and staff access changes.
8. Personal data (name, phone, email, message) is minimised, restricted to staff and never written to logs. The Kenya Data Protection Act, 2019 and the owner's privacy notice govern retention and access requests.
9. Dependencies kept minimal; `pnpm audit` before a dependency task is reported done.

---

## 11. Environments and deployment

| Environment | Hosting | Supabase project | Notes |
|---|---|---|---|
| Local | `pnpm dev` | Local Supabase via CLI | Fake seed data only |
| Preview | Vercel preview | `china-furniture-center-dev` | Never real customer data |
| Production | Vercel production | `china-furniture-center-prod` | Real data, backups on, never reset |

Separate Supabase projects and storage buckets per environment. Production secrets live only in Vercel and the owner's password manager. Database changes are timestamped SQL migrations applied with the Supabase CLI; no manual dashboard edits and no ORM migration track.

Environment variables are read only through `src/lib/env.ts`, validated with Zod at startup. `.env.example` lists names and placeholders only. The required set for v1 is documented in `INTEGRATIONS.md` Section 8.

---

## 12. Observability and operations

- Vercel function logs and build logs; no personal data or secrets in log lines.
- Brevo delivery statistics for transactional email.
- Optional Sentry for error tracking and an uptime monitor for the public site and `/api/health` after launch.
- Supabase daily backups on the production plan; test restores before launch.
- A lightweight `/api/health` route reports application and database reachability without exposing version details.

---

## 13. Out of scope and open questions

**Out of scope by design:** any feature outside the 13 screens in DESIGN.md, including commerce, customer accounts, SMS/WhatsApp automation and a second media provider.

**Open questions for the owner:**

1. Final domain and DNS owner.
2. Verified Brevo sender address and business reply-to mailbox.
3. Showroom address, phone, WhatsApp number, email and opening hours (placeholders until supplied).
4. Final sub-category list for Home Furniture and whether Office/Outdoor need sub-categories at launch.
5. Whether Turnstile is enabled at launch or added during hardening.
6. Map provider: plain embed or Leaflet/OpenStreetMap.

---

## 14. Implementation status

| Area | Status |
|---|---|
| Next.js scaffold, TypeScript, Tailwind, fonts, design tokens | Done |
| Logo at `public/brand/foshan_logo_mark_transparent.png` | Done |
| `.env.example` and documentation baseline | Done |
| Public navbar, footer, admin shell, `src/config/site.ts` | Not started |
| Supabase schema, RLS, storage bucket, seed | Not started |
| Staff auth and guards | Not started |
| Brevo provider and enquiry action | Not started |
| 6 public screens, 7 admin screens | Not started |
| Tests, accessibility and launch hardening | Not started |

The next build task is the Home screen (DESIGN.md Section 11), after the shared header and footer exist.
