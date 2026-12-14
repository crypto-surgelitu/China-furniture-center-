# docs/TASKS.md: Task board

Shared board (AGENTS.md Section 11). One task at a time. Each task has an owner (`frontend` or `backend`), a status (`todo`, `in progress`, `blocked`, `done`) and a note.

**Last updated:** 2026-12-14 (Home Part 2a QA chain: frontend-auditor + security-risk-assessor, one run each)
**Current milestone:** foundation complete; shared public layout committed; Home screen Part 2a built and committed (`4913ffb`); QA chain run 2026-12-14 — frontend-auditor 1 HIGH + 2 MEDIUM (2 fixed, rest recorded in §7), security-risk-assessor 0 in-scope findings; QA fixes + docs staged, not committed.

---

## 1. Foundation

| ID | Task | Owner | Status | Notes |
|---|---|---|---|---|
| F1 | Next.js 16.5.1 scaffold, TypeScript strict, pnpm, App Router, `@/*` alias | shared | done | `pnpm build`, lint and typecheck pass |
| F2 | Design tokens, Cormorant Garamond + Inter, base styles | frontend | done | `tailwind.config.ts`, `globals.css`, `layout.tsx` |
| F3 | Logo at `public/brand/foshan_logo_mark_transparent.png` | frontend | done | 492 × 491 PNG, correct path |
| F4 | `.env.example`, `.gitignore` opt-in, documentation baseline | shared | done | Names and placeholders only |
| F5 | `src/config/site.ts` with bracketed business placeholders | frontend | done | All placeholders present incl. `contact.whatsapp = "[WHATSAPP HERE]"` (added 2026-12-12 for the floating button) |
| F6 | Public layout: header, mobile menu, footer, WhatsApp button | frontend | done | `Navbar.tsx`, `Footer.tsx`, `WhatsAppButton.tsx` in `components/layout/`, mounted from root `layout.tsx`. QA passed at 360/390/768/1024/1280/1440: no horizontal scroll, logo clear space ≥¼ diameter, all header targets ≥24×24 (WCAG 2.5.8), header shrinks 80→72px on scroll, reduced-motion honoured. **Revised 2026-12-12 (owner direction): Navbar/Footer re-aligned to the Stitch Home export** — nav = Home (red underline) + Furniture hover-dropdown + About + Contact via `justify-between`, `md` breakpoint, label-md typography (`text-xs tracking-label`); footer = 4 columns (profile / Categories / Company / Contact) + legal bar (©, Privacy, Terms | social icons); WhatsApp glyph = official inline SVG; WhatsApp number reads `NEXT_PUBLIC_WHATSAPP_NUMBER` (falls back to `[WHATSAPP HERE]`, so the build never breaks and the href stays a valid `wa.me` URL). frontend-auditor round 1 (0 CRITICAL/HIGH in final state) → round 2 findings fixed: dropdown `aria-expanded`/`aria-controls` disclosure state, active state on the Furniture trigger, Escape restores focus to the menu button, Home link derived by href not position, mobile nav id moved onto the `<nav>`, footer contact wrapped in `<address>`; L3 (WhatsApp placeholder → share link) and L7 (Navbar file length) recorded in Section 7 as owner/deferred items. Deviations from the export are token/spec-driven and listed in Section 7. Committed as `79bc15c` (round 1), revision staged. **Awaiting owner approval before the Home screen.** |
| F7 | Admin shell: sidebar, top bar, logo, mobile drawer | frontend | todo | Built once in `(admin)/layout.tsx` |
| F8 | shadcn/ui primitives installed and themed | frontend | todo | Button, Input, Select, Dialog, Sheet, Table, Tabs, Accordion, Toast, Checkbox, Switch, Textarea |

---

## 2. Public screens (6)

Build in this order. One screen per task; wait for the owner's `next` after each.

| # | Screen | Route | Owner | Depends on | Status |
|---|---|---|---|---|---|
| 1 | Home | `/` | frontend | F5, F6, product mocks | in progress |
| 2 | Collections | `/collections` | frontend | F5, F6, category/product mocks | in progress |
| 3 | Product Detail | `/products/[slug]` | frontend | F5, F6, product mocks | todo |
| 4 | About | `/about` | frontend | F5, F6 | in progress |
| 5 | Contact | `/contact` | frontend | F5, F6, settings and enquiry mocks | in progress |
| 6 | Enquiry Confirmation | `/enquiry-confirmation` | frontend | `submitEnquiry` contract | in progress |

Screen notes:

- **Home:** editorial hero, three category tiles, featured pieces (6–8), brand statement, showroom/contact strip. No carousel, no promo strip. **Part 2a (2026-12-14):** all five sections built in `src/components/home/` (`Hero`, `CategoryTiles`, `FeaturedPieces`, `BrandStatement`, `ContactStrip` + shared `fade-rise.tsx`) and assembled in `src/app/page.tsx` (boilerplate replaced); staged only, verified with `tsc --noEmit` (exit 0), `pnpm build` (BUILD_OK) and `pnpm dev` → HTTP 200. Part 2b pending: wire "Read more" to `/products/[slug]` once catalogue data exists. **QA chain 2026-12-14 (one run per sub-agent, no re-deploys):** frontend-auditor 0 CRITICAL / 1 HIGH / 2 MEDIUM / 6 LOW — HIGH (#1 taupe-on-stone contrast) and MEDIUM (#3 reduced-motion hydration mismatch) fixed in `FeaturedPieces.tsx`/`fade-rise.tsx`, remainder recorded in §7; security-risk-assessor 0 in-scope findings. Re-verified `tsc --noEmit` (exit 0), `pnpm build` (BUILD_OK), `pnpm dev` → HTTP 200.
- **Collections:** title, category and sub-category filters, sort, 3/2/1–2 column grid, pagination or "Load more", empty state. **Built 2026-12-14:** full screen chrome + 12-card grid in `src/components/collections/` (`CollectionsHero` text band per owner decision — the Stitch screen 7e246978163c4f049fb39e93eddc6705 has no banner image; `CollectionsToolbar`, `SubCategoryChips`, `ProductGrid`, `LoadMoreButton`, all static placeholders) assembled at `/collections`; 12 WebPs converted 900w q82 (source = the `=w1920` CDN variant, 1408px cap); shadcn `ui/select.tsx` added for the sort dropdown + `popover` token pair in `globals.css`. Verified `tsc`/`build`/`dev`→200. Staged. Pending: wire filters/sort/"Load more" to the products contract (§6 NEEDS-BACKEND), loading/empty states, real product data. **QA chain 2026-12-14 (one run per sub-agent):** frontend-auditor 0 CRITICAL / 1 HIGH / 3 MEDIUM / 4 LOW — HIGH (tab tap targets) + 2 focus-state MEDIUMs fixed in `CollectionsToolbar.tsx`/`SubCategoryChips.tsx`, remainder recorded in §7 (incl. the Phase 3 wiring gaps row under the placeholder guard); security-risk-assessor 0 CRITICAL/HIGH. Re-verified `tsc`/`build`/`dev`→200.
- **Product Detail:** gallery with thumbnails, name/category/price/offer, availability, primary "Enquire on WhatsApp", secondary enquiry form link, description, specifications, related pieces.
- **About:** company profile from DESIGN.md Section 1a, craftsmanship, values, imagery. No invented awards or statistics. **Built 2026-12-14:** full Stitch export (screen `7a03ca09a73c4707b00e1a3c8e92be62`) in `src/components/about/` — `AboutHero` (dark banner + flat `bg-foreground/60` text overlay per owner decision; measured 7.83:1 contrast), `BrandStory` (export copy + stats), `Capabilities` (3 pillar cards), `Craftsmanship`, `ValuesOrShowroom` (showroom gallery), `VisitOrEnquire` (contact strip from `siteConfig.contact`). 3 WebPs (`about-banner` 1408w CDN cap, `about-craftsmanship`/`about-showroom` 900w q82). Verified `tsc`/`build`/`dev`→200. Staged. CTAs: "Explore Collections" → `/collections` (live); "Plan Your Visit" → `/contact` (pending — see §7). **QA chain 2026-12-14 (one run per sub-agent, no re-deploys):** frontend-auditor 0 CRITICAL / 2 HIGH / 1 MEDIUM / 2 LOW — both HIGHs (`fill` images missing `relative`, hero visibly corrupted) fixed in `Craftsmanship.tsx`/`ValuesOrShowroom.tsx`, remainder recorded in §7 (incl. the same-defect-on-Home out-of-scope row); security-risk-assessor run once at the end. Re-verified `tsc`/`build`/`dev`→200.
- **Contact:** address, phone, email, hours, map placeholder, enquiry form, success and error states. **Built 2026-12-14:** full Stitch export (screen `dd947c6e346f4112b7d618349a8172f2`) in `src/components/contact/` — `ContactHero` (warm-stone band + breadcrumb + "Contact us"), `ContactInfo` (siteConfig.contact details with Lucide MapPin/Phone/Mail/Clock icons, "Chat on WhatsApp" CTA, 4:3 map placeholder `contact-map.webp` with owner-neutral alt), `EnquiryForm` (VISUAL ONLY: all 7 export controls as standard HTML/shadcn inputs with zero validation logic; submit = `e.preventDefault()` + temporary "Enquiry system launching soon." alert; "Product of interest" is a dropdown per owner — one `[PRODUCT NAME HERE]` MOCK option until Phase 3). Assembled at `/contact` (resolves the About "Plan Your Visit" link). shadcn `ui/input.tsx` + `ui/textarea.tsx` generated via CLI (no new deps). Verified `tsc`/`build`/`dev`→200. Committed as `8a0d4d4`. Pending: wire the form to `submitEnquiry`/Brevo (§6), real contact values from settings. **QA chain 2026-12-14 (one run per sub-agent, no re-deploys):** frontend-auditor 0 CRITICAL / 0 HIGH / 1 MEDIUM / 3 LOW — zero code fixes needed (all live checks pass: 360px clean, 44px targets, AA contrast, `relative` map container, inert-form contract honoured); MEDIUM (map pixels still depict Foshan, China) + LOWs recorded in §7; security-risk-assessor run once at the end. Re-verified `tsc`/`build`/`dev`→200.
- **Enquiry Confirmation:** short thank-you, what happens next, contact link; no personal data in the URL; `noindex`. **Built 2026-12-14:** full Stitch export (screen `9a8068c85e124fe5a3f3a793b9da5d49`) at the owner-specified flat route `/enquiry-confirmation` in `src/components/enquiry/` — `ConfirmationContent` (Lucide check-in-circle success mark, export headline "Thank you, we have received your enquiry", export CTAs with REAL destinations per owner: "Continue browsing" → `/collections`, "Chat on WhatsApp" → wa.me with the owner's follow-up message, same digit-strip logic as `WhatsAppButton.tsx`) + `SuggestedPieces` (headed 3-card row on the SHARED `ProductCard`). Metadata: export `<title>` + `robots: { index: false }` (§2 spec). 3 WebPs (`suggested-armchair/coffee-table/credenza.webp` 900w q82). **Also this task (owner CRITICAL): `src/components/shared/ProductCard.tsx` extracted** as the single card (superset of the FeaturedPieces/ProductGrid cards — offer/old-price logic, `sizes` + `titleAs` props preserve each call site exactly); both `FeaturedPieces.tsx` and `ProductGrid.tsx` refactored to import it; render-identity probed on the prerendered HTML (Collections keeps 3 Offer badges + 3 old prices + 12 h2 + 768px sizes; Home keeps 6 h3 + 640px sizes). Verified `tsc`/`build` (8/8 pages) /`dev`→200. Staged. Pending: wire the CTAs' "Read more"/Phase 3 product links, `submitEnquiry` contract.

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
| **Header search icon has no search feature** — links to `/collections`, accessible name is now "Browse the collection" (was the misleading "Search" / "Search the collection") | owner + frontend | Confirm behaviour or specify search scope before Part 2 |
| **Legal row copy** `© 2026 Foshan Furniture Industry Limited` — DESIGN.md §5 requires "a small legal row" but specifies no text | owner | Confirm wording; no privacy/terms page exists yet, so none is linked |
| **Social hrefs are placeholders** (`[FACEBOOK URL HERE]`, `[INSTAGRAM URL HERE]`) and render as broken links until supplied | owner | Footer social links 404 until real URLs exist |
| **Root `layout.tsx` mounts the public Navbar, Footer and WhatsApp button for every route** (owner-directed for Part 1) | owner + frontend | Must move to a `(public)` route group before any `/admin` screen ships, or the admin panel inherits the public chrome |
| **Stitch Home export caps at 1408×768** (CDN ignores requests above `=w1920`) | owner | Hero image cannot reach the 1920w target; request a higher-resolution export before production |
| Pre-existing peer warning: `eslint@10` vs `eslint-plugin-import/jsx-a11y/react` (support ≤9) | owner | Unrelated to this task; lint passes. Changing the eslint major is a shared-config change needing approval |
| **2026-12-12 frontend-auditor H1 (HIGH): `text-taupe` (#6E665E) on the stone footer (#EAE4DB) = 4.46:1, below WCAG AA 4.5:1** — root cause is DESIGN.md §3 itself (taupe for secondary text + stone footer) | owner | **Interim fix applied 2026-12-12:** all six footer usages swapped to `text-foreground` (13.58:1). Root fix needs a token decision: darken `taupe` to ≥4.5:1 on stone (e.g. `#6D655D` = 4.53:1) in **both** `globals.css` `--taupe` and `tailwind.config.ts` `taupe` (they are separate sources — see M7). Owner to approve the token change in DESIGN.md §3 |
| **2026-12-12 frontend-auditor H2 (HIGH): `src/app/page.tsx` is still create-next-app boilerplate** (arbitrary values, non-token colours, external Vercel links) rendering under the new shared layout | frontend | **RESOLVED 2026-12-14 (Part 2a):** boilerplate replaced wholesale by the Home screen (hero, category tiles, featured pieces, brand statement, contact strip in `src/components/home/`); staged and verified (`tsc`/`build`/`dev`→200) |
| **2026-12-12 frontend-auditor M3/M4 (MEDIUM): nav sits left-of-centre and "Enquire" is outlined, but DESIGN.md §5 says "centre or right nav" and a "quiet text button"** | owner | **RESOLVED 2026-12-12 by owner direction to match the Stitch export:** nav now centres via `justify-between` (logo \| nav \| actions), Enquire is a plain text link with no border. Visual sign-off still belongs to the owner (docs/design/ contains no exports) |
| **2026-12-12 owner direction: match the Stitch export exactly** — nav is now Home, Furniture (hover dropdown: All/Home/Office/Outdoor), About, Contact at `md`+; mobile drawer is Home, Furniture, About, Contact in-flow inside the header; footer is 4 columns (profile, Categories, Company, Contact) + legal bar (©, Privacy, Terms, social icons right). This supersedes the flat 6-link nav in DESIGN.md §5 for the header only | owner | Confirmed against DESIGN.md §3/§4/§10 — all values still map to tokens. If the owner prefers the DESIGN.md §5 flat nav, revert to the round-1 Navbar (commit `79bc15c`) |
| **LinkedIn social icon omitted from the footer legal bar** — Stitch shows Instagram/Facebook/LinkedIn, but `siteConfig.socials` has only `facebook` and `instagram` | owner | Add `socials.linkedin = "[LINKEDIN URL HERE]"` to `src/config/site.ts` (shared config, needs approval) and the icon will render; the export's Lucide-geometry SVG is ready |
| **Legal row now matches Stitch:** `© Foshan Furniture Industry Limited` (no year), plus `Privacy` and `Terms` links as `#privacy`/`#terms` anchors — no such pages exist | owner | Confirm wording; build privacy/terms pages before launch (they are not among the 13 catalogue screens). Resolves the earlier "legal row copy" and build-time-year (L5) questions |
| **Floating WhatsApp button becomes a WhatsApp _share_ link until the number is supplied** — `siteConfig.contact.whatsapp` now reads `process.env.NEXT_PUBLIC_WHATSAPP_NUMBER` (wired 2026-12-12), falling back to `[WHATSAPP HERE]`; with no env var the placeholder strips to `""`, so the href renders `https://wa.me/?text=…` instead of a company chat (frontend-auditor round 2, L3) | owner | Owner sets `NEXT_PUBLIC_WHATSAPP_NUMBER` (digits only, E.164) in `.env.local`/deployment env — no code change needed. Inventing a number is forbidden (AGENTS §2.4) |
| **`Navbar.tsx` is ~240 lines vs the ~200-line component guidance (AGENTS §7)** — the fix is to extract the dropdown/drawer into `NavDropdown.tsx`/`MobileMenu.tsx`, but that would exceed this task's explicit 3-file cap (frontend-auditor round 2, L7) | frontend | Extract in the next layout task if the file keeps growing; the render function itself is within the cap |
| **Footer Company column verified against the Stitch export (round 2, L4):** the export's Company column is Home, About, Contact — matches `companyLinks` exactly; no change was needed | — | Closed 2026-12-12 (re-fetched screen `0ee4ba0ff813468aa291b1e3d02ebdaa` to confirm) |
| **2026-12-12 frontend-auditor M2 (MEDIUM): root layout wraps children in a `<div>`, so no `<main>` is guaranteed** | frontend | Deferred to Part 2: switch wrapper to `<main id="main-content">` and remove page-level `<main>` in the same change (avoid nesting) |
| **2026-12-12 frontend-auditor M7 (MEDIUM): colour tokens defined twice** — raw hex in `tailwind.config.ts` (`taupe`, `brand-red`, `whatsapp`) vs CSS vars in `globals.css`; editing one silently does nothing for the other | owner + frontend | Mechanism change to shared token setup; needed before the H1 token fix can land in one place. `background`/`foreground` already use the correct `var(--…)` pattern |
| **2026-12-12 frontend-auditor M8 (MEDIUM): `sharp@^0.35.6` added to shared `package.json` without a recorded justification** (AGENTS §10.5); also redundant at runtime — `next@16.5.1` already depends on it | owner | One-off WebP conversion tool for Part 1 imagery. Keep with a `docs/DECISIONS.md` note, or `pnpm remove sharp` — app does not need it at runtime |
| **2026-12-12 frontend-auditor M9 (MEDIUM): `public/images/logo-foshan.webp` is an orphan** — referenced nowhere; DESIGN.md §2 permits only the transparent PNG mark | owner | Kept because Part 1 explicitly instructed converting logo images; owner to confirm keep or delete (the header/footer use `/brand/foshan_logo_mark_transparent.png` only) |
| **2026-12-12 frontend-auditor M10 (MEDIUM): WhatsApp button fails WCAG 1.4.11** — white icon on #25D366 = 1.98:1, green disc on ivory = 1.82:1 (both < 3:1) | owner | Inherent to DESIGN.md §3/§5 (WhatsApp green, white glyph). Owner to accept as brand-standard or specify a 3:1 cue (e.g. hairline charcoal ring); frontend must not change it unilaterally. Icon is now the official WhatsApp SVG (owner-supplied path, 2026-12-12) — contrast unchanged |
| **2026-12-12 frontend-auditor L6 (LOW): placeholder `[WHATSAPP HERE]` strips to an empty `wa.me` recipient** — button opens a share sheet, not a chat | owner | Expected until the number is supplied; store in E.164 with country code, then hide/disable the button while the value is still a bracketed placeholder |
| **2026-12-14 frontend-auditor #1 (HIGH): taupe `text-muted-foreground` category label on the stone `bg-secondary` section = 4.46:1, below WCAG AA** (`FeaturedPieces.tsx`) | frontend | **FIXED 2026-12-14:** the featured card is now an ivory panel (`border border-border bg-background`) so the label sits on ivory = 5.18:1; the hairline border moved from the image to the card, matching the owner card spec ("thin border-border"). Verified by `tsc`/`build` + own review — no auditor re-deploy per the owner's QA protocol |
| **2026-12-14 frontend-auditor #2 (MEDIUM): `FeaturedPieces` category labels "Home & Living" / "Office" / "Outdoor" match neither DESIGN.md §7 category names** ("Home Furniture", "Office Furniture", "Outdoor & More") nor the `siteConfig.navLinks` labels used by `CategoryTiles` — two naming systems on one page | owner | Labels are owner-directed (owner prompt 2026-12-13: map each label to what the image shows — sofa/dining-table/bed → Home & Living; office-chair/conference-table → Office; outdoor-chair → Outdoor). No code change made; owner to decide whether to keep them or align with DESIGN.md §7 / siteConfig naming |
| **2026-12-14 frontend-auditor #3 (MEDIUM): reduced-motion hydration mismatch in `fade-rise.tsx`** — `useReducedMotion()` initialises from `matchMedia` during the client's first render (verified in framer-motion v15 `use-reduced-motion.mjs:36-37`), so a reduced-motion client rendered a fragment where SSR rendered a `motion.div` (recoverable hydration error; sections invisible until hydration finished) | frontend | **FIXED 2026-12-14:** hook branch replaced with `MotionConfig reducedMotion="user"` — identical markup on server and client. Behaviour note for the owner: reduced-motion users now get a plain 0.5s opacity fade with the y-rise disabled (framer-motion's built-in handling) instead of no animation at all — veto if full suppression is preferred |
| **2026-12-14 frontend-auditor #4/#5 (LOW): `<section>` blocks without headings** (`CategoryTiles.tsx`, `BrandStatement.tsx`) — sections are expected to be headed | frontend | Deferred: the owner specified "semantic `<section>` per block" for Part 2a; fix by adding visually-hidden headings (copy decision) or downgrading to `<div>` in the next Home task |
| **2026-12-14 frontend-auditor #6 (LOW): hero headline/link contrast is asset-dependent** — charcoal on the photo passes (>10:1) because `hero-living.webp` lower-left is light; no scrim, so a darker hero swap would silently break it | frontend | Advisory: re-check contrast if the hero image is replaced; DESIGN.md §6 forbids gradients, so any scrim would need an owner decision |
| **2026-12-14 frontend-auditor #7 (LOW): featured alt texts are bare nouns** ("Sofa", "Bed", …) — valid but minimal while product names are placeholders | frontend | Deferred to Part 2b: real product names become the alt text when catalogue data lands |
| **2026-12-14 frontend-auditor #8 (LOW): `CategoryTiles` label lookup can yield `undefined`** if a `siteConfig.navLinks` href ever changes → empty `<p>` and a link with no accessible name (image `alt=""`) | frontend | Latent only (all three hrefs match today); harden with a fallback or derive label+href from one source in the next Home task |
| **2026-12-14 frontend-auditor #9 (LOW): mixed file naming in `src/components/home/`** — five PascalCase files (owner-specified names) vs kebab-case `fade-rise.tsx` (AGENTS.md §5) | owner | Owner named the five section files in the Part 2a prompt; AGENTS.md §5 prefers kebab-case. Owner to pick one convention — renaming is a small import-only change |
| **2026-12-14 security-risk-assessor (out of scope — backend + owner): a live-format Brevo API key is present in the untracked, gitignored `.env.local`** — never committed (verified via `git log --all --full-history`, `git check-ignore`), not referenced by any client code; no exposure from the Home screen. Key material intentionally not reproduced here (AGENTS §8 Secrets) | owner + backend | Rotate the key in the Brevo dashboard if it was ever shared or pasted anywhere; keep `.env*` gitignored (already the case) |
| **2026-12-14 QA frontend-auditor (Collections) HIGH: category tab tap targets ≈26px < 44px** (WCAG 2.5.8 — `CollectionsToolbar.tsx`) | frontend | **FIXED 2026-12-14:** tabs are now `min-h-11 flex items-end pb-2` (underline stays tight under the label); the same pass added token `focus-visible:ring-3 ring-ring/50` to tabs and chips (auditor MEDIUMs #2/#3) and corrected the stale navLinks citation in `collections/page.tsx`. Verified by `tsc`/`build`/`dev`→200 + own review — no auditor re-deploy per the owner's QA protocol |
| **2026-12-14 QA frontend-auditor (Collections) MEDIUM: Sort popup focus cursor is nearly invisible** — `SelectItem` focus is `focus:bg-accent` (stone-on-ivory ≈1.16:1) with no text change (`src/components/ui/select.tsx:119`) | frontend | Deferred: theming the generated shadcn primitive (suggest `focus:bg-foreground focus:text-background` like the active chip, or a token focus ring); note a future `shadcn add select --overwrite` would revert the theme — record it in docs/DECISIONS.md when applied |
| **2026-12-14 QA frontend-auditor (Collections) LOW batch:** `aspect-[4/5]` bracket syntax (Tailwind v4 supports `aspect-4/5` — style nit only); `aria-label="Sort"` excludes the selected value from the trigger's accessible name; `<section>` landmarks without visible headings (same pattern as the deferred Home #4/#5) | frontend | Deferred to the next Home/Collections cleanup, to be resolved together with the Home #4/#5 heading decision |
| **2026-12-14 QA frontend-auditor (Collections) DEFERRED — Phase 3 wiring gaps (owner PLACEHOLDER GUARD):** when the products/category contract (§6) lands — (1) "Read more" becomes an anchor to `/products/[slug]` (also Home Part 2b), (2) tabs/chips/category labels become data-driven with ONE category naming system (cf. the 2026-12-14 #2 row), (3) loading/empty/error states for Collections, (4) re-check `sizes` if the grid spec changes, (5) `aria-pressed` → `aria-current`/tab semantics if the controls become navigational | backend / Phase 3 | Not defects — the inert tabs/chips/Sort/Load more/Read more are intentional static placeholders pending Phase 3 wiring (owner instruction 2026-12-14) |
| **2026-12-14 QA security-risk-assessor (Collections) carry-forwards (out of scope — owner + backend):** no security headers in `next.config.ts` (AGENTS §13 "after approval" deferral) and `src/lib/env.ts` not yet created — when created it must keep `BREVO_API_KEY`/service-role server-only and out of any `NEXT_PUBLIC_` variable | owner + backend | Collections screen itself: 0 CRITICAL/HIGH, no secret/env leaks, no XSS/injection surface, clean client/server boundary — recorded for the hardening backlog |
| **2026-12-14 About build (owner-directed record): the "Plan Your Visit" CTA in `ValuesOrShowroom.tsx` renders `href="/contact"`, but the /contact screen does not exist yet** — it is Phase 2, the next screen (TASKS §2 #5) | frontend | **RESOLVED 2026-12-14:** the Contact screen shipped (`/contact`, verified HTTP 200), so the link is live. "Explore Collections" links to the committed `/collections` route |
| **2026-12-14 Contact build (owner decisions, pre-build Q&A + CRITICAL REMINDER):** (1) form = FULL export controls (7 incl. "I am interested in" select + consent checkbox) with "Product of interest" swapped to a dropdown; (2) form is VISUAL ONLY — standard HTML/shadcn inputs, NO validation logic (no required rules, no react-hook-form/zod), the submit button itself calls `e.preventDefault()` and shows a temporary "Enquiry system launching soon." alert; (3) map alt = "Decorative map illustration of showroom location" (neutral — the export's alt asserted Foshan, China, contradicting DESIGN §1a Mombasa); (4) phone input placeholder `+254 XXX XXX XXX` (no +86 hint); (5) `[X HERE]` values served from `siteConfig.contact` | owner | Recorded; form wiring to `submitEnquiry`/Brevo is Phase 3 (§6 NEEDS-BACKEND) |
| **2026-12-14 Contact build (frontend record): the "Product of interest" dropdown has one MOCK option `[PRODUCT NAME HERE]`** — no catalogue data exists yet (products contract §6); options must become real product data in Phase 3 | frontend | Owner PLACEHOLDER GUARD — intentional static placeholder (DESIGN §11), like the Home/Collections `[PRODUCT NAME HERE]` cards |
| **2026-12-14 Contact build (frontend record): the map block's "Get directions" link renders `href="#"` (export-literal) and phone/email values render as plain text (not `tel:`/`mailto:` links) while they are `[X HERE]` placeholders** | frontend + owner | Same dead-anchor bucket as the `id="contact-strip"` row; values become links when Phase 3 settings supply real contact details. Owner to supply a directions/maps URL if a real destination exists |
| **2026-12-14 QA frontend-auditor (Contact) MEDIUM: the map image's PIXELS visibly assert Foshan, China** — rendered text includes "CONTACT - Foshan HQ", "Foshan (China)", "Pearl River Delta", "Louvre Furniture Mall" and pins the company in Foshan, contradicting DESIGN §1a (Mombasa); the image is also native 359×195 (upscaled ~1.4× in the 493px desktop column) and carries Stitch export-widget chrome (duplicate title bar, legend, district carousel tabs). The owner's 2026-12-14 decision neutralised the ALT text only | owner | **Owner-accepted placeholder** (decision: "Neutral alt, keep image"); captioned `[MAP HERE]` and already deferred to the Phase 3 map replacement. Replace with a real Mombasa map/directions embed when the settings/Phase 3 land; confirm the placeholder is acceptable until then |
| **2026-12-14 QA frontend-auditor (Contact) LOW batch:** (a) `aspect-[4/3]` bracket syntax — cross-reference for the existing About/Collections bracket-cleanup bucket; (b) dead anchor `id="enquiry-form"` in `EnquiryForm.tsx` (same class as `id="contact-strip"`; plausibly the Phase-3 target for the product-page "Send an enquiry" link per DESIGN §8 — keep and link, or remove); (c) the four contact details are nested `div`s — canonically `<dl>/<dt>/<dd>` (footer already uses `<address>` for contact data, TASKS F6); no WCAG failure | frontend | Deferred to the next cleanup pass together with the existing bracket-syntax/unheaded-section rows; the `<dl>` swap is a small pure-semantics change |
| **2026-12-14 QA frontend-auditor (Contact) out-of-scope notes (no action):** (1) stale comment in `src/components/about/ValuesOrShowroom.tsx:12` says "/contact does not exist yet" — false since `/contact` shipped (one-line comment fix in the next About pass); (2) at some 360px scroll positions the fixed WhatsApp FAB transiently clips the right edge of the "Chat on WhatsApp" CTA (label stays visible; involves the F6-approved `WhatsAppButton`, standard FAB behaviour); (3) `docs/design/` contains no export images, so visual comparison against the Stitch export was NOT possible — visual QA ran against the built page itself (DOM metrics + screenshots, removed); (4) dev-console LCP advisory about `loading=eager` — current lazy loading is correct per AGENTS §7 (priority limited to hero/first gallery) | frontend / owner | Recorded for completeness; nothing in scope to fix |
| **2026-12-14 QA security-risk-assessor (Contact) INFO — Phase 3 form-wiring guard: the EnquiryForm must gain NO `action`/`method` attribute until `submitEnquiry` is wired.** The form is currently safe by construction (no action/method/onSubmit → native GET submission has no target), but adding `method="post"`/`action` before wiring `onSubmit` would cause native GET navigation that puts PII in the URL and server logs | backend + frontend | Recorded as a Phase 3 handoff constraint (§6); runtime-verified inert in this QA (0 fetch/storage/navigation, submit event never fired) |
| **2026-12-14 QA security-risk-assessor (Contact) INFO: `src/config/site.ts:4` `url: "http://localhost:3000"` is a dev placeholder** — if consumed by canonical/OG URL generation before launch it would emit `http://` canonicals (SEO, not a security issue; not referenced by the Contact files) | owner + frontend | Set the real production URL in the SEO pass (canonical URLs, sitemap, OG) before launch |
| **2026-12-14 Enquiry Confirmation build (owner decisions, pre-build Q&A + CRITICAL blocks):** (1) CTAs = export labels with real destinations ("Continue browsing" → `/collections`, "Chat on WhatsApp" → wa.me); (2) full export scope incl. "Suggested pieces"; (3) product photos converted 900w/q82 (the 400px/q90 icon spec doesn't apply — the screen has no icon images, the success mark is a Lucide glyph); (4) `src/components/shared/ProductCard.tsx` extracted as the ONE card (owner CRITICAL: preserve ALL props/behaviour incl. ProductGrid's offer/old-price logic, refactor BOTH call sites, stage all three files together); (5) "Chat on WhatsApp" pre-fill "Hi, I just submitted an enquiry and would like to follow up." (owner copy), same digit-strip logic as `WhatsAppButton.tsx`; (6) route = flat `/enquiry-confirmation` (owner-specified; AGENTS §5 sketch shows `enquiry/confirmation/` — the repo's routes are flat pending the `(public)` route-group move) | owner | Recorded. In the shared card, Home's price `<p>` was normalised to the Collections form (inert `flex items-baseline gap-3` wrapper + inner `<span>` — pixel-identical, the only DOM change); `sizes`/`titleAs` props keep both pages byte-faithful (verified by prerendered-HTML probe). `SuggestedPieces` cards use the established ivory-panel card, not the export's image-border-only card (owner: "no new card variant") |
| **2026-12-14 QA frontend-auditor (About) HIGH ×2 (same root cause): `fill` images in `aspect-[4/3]` containers missing `relative`** — measured live: both photos detached to document top (y=0) and painted over the hero, so the About hero displayed `about-showroom.webp` instead of `about-banner.webp`; Next.js logged `parent element with invalid "position"` (`Craftsmanship.tsx:23`, `ValuesOrShowroom.tsx:49`) | frontend | **FIXED 2026-12-14:** `relative` added to both aspect containers, matching the correct pattern in `ProductGrid.tsx:110`. Verified by `tsc`/`build` + own review — no auditor re-deploy per the owner's QA protocol |
| **2026-12-14 QA frontend-auditor (About) MEDIUM: `about/page.tsx` metadata omits `openGraph`** — title/description are correct; `collections/page.tsx` has the same gap, so it is a project-wide convention, not an About regression | frontend | Deferred: add `openGraph` (title/description/images) to all page metadata in one SEO pass (TASKS §5 SEO row) so pages stay consistent |
| **2026-12-14 QA frontend-auditor (About) LOW batch:** (a) dead anchor `id="contact-strip"` in `VisitOrEnquire.tsx` (repo-wide grep: only its own definition — remove or link it); (b) `aspect-[4/3]` bracket syntax (same style nit as the Collections `aspect-[4/5]` row — Tailwind v4 supports `aspect-4/3`, established repo pattern, no aspect token exists) | frontend | Deferred to the next cleanup pass together with the Collections bracket-syntax and unheaded-`<section>` rows |
| **2026-12-14 QA frontend-auditor (About) out-of-scope — Home has the SAME `fill`-without-`relative` defect:** all 6 `FeaturedPieces.tsx` images measured at document y=0 with the same Next.js console warning | frontend | Separate task (Home file, not touched here): add `relative` to the 6 aspect containers in `FeaturedPieces.tsx` in the next Home pass |
| **2026-12-14 QA frontend-auditor (About) out-of-scope — no skip link (WCAG 2.4.1):** first Tab lands on the logo; bypass blocks need a skip link in the shared Navbar/root layout (`components/layout/`, not in this task's scope) | frontend | Add a "Skip to content" link in the shared layout task (with the `(public)` route-group move) |
| **2026-12-14 QA frontend-auditor (About) out-of-scope — `src/app/sitemap.ts` and `robots.ts` do not exist** (AGENTS §5 structure lists both; affects every page) | frontend | Build in the SEO pass (TASKS §5) |

---

## 8. Next task

**Home screen (Screen 1):** the shared header, footer, WhatsApp button and `src/config/site.ts` now exist (F5 + F6, done 2026-12-12) and are staged. Build the Home screen next **once the owner approves the header and footer**, because they must be identical on every public page.

Home imagery is already converted and waiting in `public/images/`: `hero-living.webp` (1408×768, the maximum the Stitch CDN serves), `tile-home/office/outdoor.webp`, and six `featured-*.webp` pieces, all WebP q82 at 900w except the hero.

Before the Home screen, resolve the Section 7 open decisions raised by the 2026-12-12 frontend-auditor that affect it: the search icon destination, hero source resolution, nav position and "Enquire" button style (M3/M4), and the taupe token contrast fix (H1/M7). The Home screen must also replace the boilerplate `src/app/page.tsx` (H2) in the same change.
