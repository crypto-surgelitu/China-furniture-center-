# docs/TASKS.md: Task board

Shared board (AGENTS.md Section 11). One task at a time. Each task has an owner (`frontend` or `backend`), a status (`todo`, `in progress`, `blocked`, `done`) and a note.

**Last updated:** 2026-12-11
**Current milestone:** foundation complete; first screen not started.

---

## 1. Foundation

| ID | Task | Owner | Status | Notes |
|---|---|---|---|---|
| F1 | Next.js 16.5.1 scaffold, TypeScript strict, pnpm, App Router, `@/*` alias | shared | done | `pnpm build`, lint and typecheck pass |
| F2 | Design tokens, Cormorant Garamond + Inter, base styles | frontend | done | `tailwind.config.ts`, `globals.css`, `layout.tsx` |
| F3 | Logo at `public/brand/foshan_logo_mark_transparent.png` | frontend | done | 492 × 491 PNG, correct path |
| F4 | `.env.example`, `.gitignore` opt-in, documentation baseline | shared | done | Names and placeholders only |
| F5 | `src/config/site.ts` with bracketed business placeholders | frontend | todo | `[ADDRESS HERE]`, `[PHONE HERE]`, `[EMAIL HERE]`, `[WHATSAPP HERE]`, hours |
| F6 | Public layout: header, mobile menu, footer, WhatsApp button | frontend | todo | Built once in `components/layout/`; DESIGN.md Section 5a |
| F7 | Admin shell: sidebar, top bar, logo, mobile drawer | frontend | todo | Built once in `(admin)/layout.tsx` |
| F8 | shadcn/ui primitives installed and themed | frontend | todo | Button, Input, Select, Dialog, Sheet, Table, Tabs, Accordion, Toast, Checkbox, Switch, Textarea |

---

## 2. Public screens (6)

Build in this order. One screen per task; wait for the owner's `next` after each.

| # | Screen | Route | Owner | Depends on | Status |
|---|---|---|---|---|---|
| 1 | Home | `/` | frontend | F5, F6, product mocks | todo |
| 2 | Collections | `/collections` | frontend | F5, F6, category/product mocks | todo |
| 3 | Product Detail | `/products/[slug]` | frontend | F5, F6, product mocks | todo |
| 4 | About | `/about` | frontend | F5, F6 | todo |
| 5 | Contact | `/contact` | frontend | F5, F6, settings and enquiry mocks | todo |
| 6 | Enquiry Confirmation | `/enquiry/confirmation` | frontend | `submitEnquiry` contract | todo |

Screen notes:

- **Home:** editorial hero, three category tiles, featured pieces (6–8), brand statement, showroom/contact strip. No carousel, no promo strip.
- **Collections:** title, category and sub-category filters, sort, 3/2/1–2 column grid, pagination or "Load more", empty state.
- **Product Detail:** gallery with thumbnails, name/category/price/offer, availability, primary "Enquire on WhatsApp", secondary enquiry form link, description, specifications, related pieces.
- **About:** company profile from DESIGN.md Section 1a, craftsmanship, values, imagery. No invented awards or statistics.
- **Contact:** address, phone, email, hours, map placeholder, enquiry form, success and error states.
- **Enquiry Confirmation:** short thank-you, what happens next, contact link; no personal data in the URL; `noindex`.

---

## 3. Admin screens (7)

| # | Screen | Route | Owner | Depends on | Status |
|---|---|---|---|---|---|
| 7 | Login | `/admin/login` | frontend + backend | F7, auth actions | todo |
| 8 | Dashboard | `/admin` | frontend | F7, stats query/mocks | todo |
| 9 | Products List | `/admin/products` | frontend | F7, admin product query/mocks | todo |
| 10 | Add/Edit Product | `/admin/products/new`, `/admin/products/[id]/edit` | frontend | F7, upload route, product actions/mocks | todo |
| 11 | Categories | `/admin/categories` | frontend | F7, category actions/mocks | todo |
| 12 | Enquiries | `/admin/enquiries` | frontend | F7, enquiry query/actions/mocks | todo |
| 13 | Settings | `/admin/settings` | frontend | F7, settings action/mocks | todo |

Screen notes:

- **Login:** centred card, logo, email, password, sign-in, error state; no public navigation.
- **Dashboard:** product, draft and new-enquiry counts; quick "Add product".
- **Products List:** search, status/category filters, table or stacked cards on mobile, featured toggle, edit/delete, bulk delete with confirmation, pagination, empty and loading states.
- **Add/Edit Product:** basic info, category/sub-category, price and offer, price-on-request, descriptions, specifications, image uploader with reorder/cover, availability, featured, status, save/publish/delete.
- **Categories:** add, rename, reorder, delete; sub-categories; delete blocked when products exist.
- **Enquiries:** table with product, name, phone, message preview, date, status; status update.
- **Settings:** WhatsApp, phone, email, address, opening hours; save confirmation and validation.

---

## 4. Backend tasks

| ID | Task | Owner | Status | Notes |
|---|---|---|---|---|
| B1 | Supabase project setup and staff user | backend | todo | Public sign-up off; TOTP MFA |
| B2 | Migrations: categories, products, product_images, enquiries, admin_users, site_settings, audit_log | backend | in progress | Phase 1 applied 2026-12-11: `1796996240_phase1_core_schema` (categories, products, enquiries, admin_users). Phase 2: product_images, site_settings, audit_log, richer product columns — see `docs/DATABASE.md` §1a |
| B3 | RLS policies and SQL tests | backend | in progress | Phase-1 policies live and MCP smoke-tested (published-only reads, anon insert `status='new'` enforced, staff-only enquiry/admin reads). Security assessment 2026-12-11: C1/C2 FIXED (`1796997070_phase1_security_revoke_default_grants`), H1–L4 deferred in Section 7. pgTAP suite in `supabase/tests/` pending local Supabase CLI |
| B4 | `product-images` bucket and storage policies | backend | todo | 8 MB; JPEG/PNG/WebP; staff writes |
| B5 | Server clients and `src/lib/env.ts` | backend | todo | Zod validation at startup |
| B6 | Auth guards: `requireStaff()`, `requireOwner()` | backend | todo | Used by every admin action |
| B7 | Brevo provider and enquiry templates | backend | todo | Native `fetch`; non-fatal failures |
| B8 | Enquiry action and rate limit | backend | todo | Persist first, email second |
| B9 | Product and category queries/actions | backend | todo | Typed contracts in `schemas.ts`, `types.ts` |
| B10 | Upload route and image cleanup | backend | todo | Server-side type/size/signature checks |
| B11 | Settings query/action and audit entries | backend | todo | Single-row settings |
| B12 | Seed data | backend | todo | Categories and fake sample products only |

---

## 5. Quality and launch

| Task | Owner | Status | Notes |
|---|---|---|---|
| Vitest setup and schema/formatter tests | shared | todo | Add after the first contracts exist |
| Playwright: browse → product → enquiry; admin login/product CRUD | shared | todo | Core journeys from AGENTS.md Section 9 |
| axe accessibility pass on every screen | frontend | todo | WCAG AA |
| Visual check against `docs/design/` at 1440 and 390 | frontend | todo | Report deviations |
| Mobile checks at 360, 390, 768, 1024, 1280, 1440 | frontend | todo | No horizontal scroll |
| SEO: metadata, sitemap, robots, product JSON-LD | frontend | todo | Canonical URLs |
| Security headers in `next.config.ts` | shared | todo | After approval |
| Lighthouse mobile ≥ 90 on core pages | shared | todo | Performance, accessibility, best practices, SEO |
| Production Supabase, backups and restore test | backend | todo | Before launch |
| Brevo domain verification and delivery test | backend | todo | SPF, DKIM, DMARC |
| Privacy notice and data-request process | shared | todo | Kenya DPA, 2019; owner/legal review; not one of the 13 catalogue screens |

---

## 6. Handoffs

### NEEDS-BACKEND: Product and category contract

**Screen / component:** Home, Collections, Product Detail, Products List, Add/Edit Product, Categories.
**Data needed:** published products with images; category tree; filters (category, sub-category, search, price, availability); sort (newest, price low/high); pagination.
**Actions needed:** `createProduct`, `updateProduct`, `deleteProduct` (soft), `setProductStatus`, `toggleFeatured`, `removeProductImage`; category CRUD and reorder.
**Permissions:** staff only; public reads published rows.
**Until ready:** typed mocks in `src/features/products/mocks.ts` and `src/features/categories/mocks.ts` with the same signatures.

### NEEDS-BACKEND: Enquiry submission and Brevo

**Screen / component:** Contact, Product Detail enquiry, Enquiry Confirmation, Admin Enquiries.
**Data needed:** enquiry id, product name (optional), status, created date.
**Actions needed:** `submitEnquiry`, `updateEnquiryStatus`; Brevo admin notification and customer confirmation.
**Permissions:** public insert; staff read/update.
**Until ready:** typed mock in `src/features/enquiries/mocks.ts`; the confirmation screen must not claim an email was sent.

### NEEDS-BACKEND: Settings

**Screen / component:** Contact, footer, Home showroom strip, Admin Settings.
**Data needed:** WhatsApp, phone, email, address, opening hours.
**Actions needed:** `updateSiteSettings`.
**Permissions:** public read; owner update.
**Until ready:** `src/config/site.ts` placeholders.

### BACKEND-READY

None yet.

---

## 7. Blockers and open decisions

| Item | Owner | Impact |
|---|---|---|
| **C1 (CRITICAL): platform default table grants allowed anon/non-staff `TRUNCATE` of all 4 tables** — security-risk-assessor 2026-12-11, verified live; RLS does not govern TRUNCATE | backend | **FIXED 2026-12-11** in `1796997070_phase1_security_revoke_default_grants` (owner-approved after report): `REVOKE ALL` from anon/authenticated + minimal re-grants + default-ACL reset. Verified: truncate as anon → `42501`. Formal pgTAP assertion still pending (local CLI) |
| **C2 (CRITICAL): full INSERT/UPDATE/DELETE table privileges to anon/authenticated** — RLS was the only control | backend | **FIXED 2026-12-11** by the same migration; verified minimal privilege matrix + live `42501` denials (anon select/insert admin_users, anon update products, anon select enquiries) |
| **H1 (HIGH): `is_staff()` security-definer function callable by anon via RPC** | backend | Next-session `revoke execute … from public, anon, authenticated` |
| **H2 (HIGH): staff provisioning must precede first login + auth config unverifiable via MCP** | owner + backend | Owner: verify in Supabase Dashboard — public sign-up DISABLED, TOTP MFA ENFORCED. Backend: idempotent `admin_users` provisioning path + staff-only diagnostic RPC |
| M1/M2/M3 (MEDIUM): created_at spoofing on anon insert; no DB rate limit; no length constraints | backend | Next-session: insert-policy created_at guard or column grants; trigger quota + check constraints per docs/DATABASE.md §3.4 |
| L1/L2/L5 + force-RLS (LOW): staff row visibility; staff update limited to status; migration idempotency | backend | Phase-2 hardening with `is_owner()`, column-level grants, `create or replace` guards |
| Phase-2 storage bucket inherits the same default-grant problem | backend | When B4 creates `product-images`, revoke anon/authenticated write grants on `storage.objects` the same way as C1 |
| Final domain and DNS | owner | Canonical URL, email links, deployment |
| Verified Brevo sender and reply-to | owner | Email delivery |
| Showroom address, phone, WhatsApp, email, hours | owner | Contact, footer, Home, Settings |
| Sub-category depth for Office/Outdoor | owner | Category admin and Collections filters |
| Availability vocabulary | owner | Product schema and UI labels |
| Maximum images per product | owner | Uploader and schema validation |
| Turnstile at launch or hardening | owner | Enquiry security and env vars |

---

## 8. Next task

**F5 + F6:** create `src/config/site.ts` and the shared public header/footer, then build the Home screen (Screen 1). Do not start the Home screen until the header and footer are approved, because they must be identical on every public page.
