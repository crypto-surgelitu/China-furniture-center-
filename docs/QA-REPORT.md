# QA-REPORT.md — Phase 10 Full E2E QA Sweep & Audit

**Date:** 2026-12-18
**Scope:** Public site + admin panel (dev server `http://localhost:3000`)
**Method:** Static source scan (ripgrep) + live Playwright walkthrough (desktop 1440×900, mobile overflow check at 390×844) + read-only Supabase checks.
**Workspace:** locked to `China-furniture-center-`.
**Constraints honored:** No sub-agents. No new dependencies. No production settings saved. No real data changed except one test enquiry created and deleted. Nothing committed.

---

## Executive Summary

**Verdict: FAIL for launch (strict QA).**

No 500 errors, no auth failures, and every core page renders and returns HTTP 200. Public contact submission works end-to-end (confirmed enquiry created, visible in admin, deleted through the admin trash + confirm flow), and all admin screens load with real data. Mobile 390px sweep showed zero horizontal overflow on the 8 public pages checked.

However, a public launch would ship **1 Critical** issue and several **Major** issues:

- The primary "Enquire on WhatsApp" CTAs (floating button, Home strip, Contact card, Product Detail) open `https://wa.me/0738613981?...` — the number is stored/passed in local format with a leading `0`; `wa.me` requires the international format (e.g. `254…`) and omits the leading zero.
- Bracketed DESIGN.md §11 placeholders are still visible on public pages (Product Detail, About, Privacy Policy, Terms).
- Footer social icons are broken links whose `href` values are literally `[INSTAGRAM URL HERE]`, `[FACEBOOK URL HERE]`, `[LINKEDIN URL HERE]`.
- A pre-existing QA test category ("QA Test Category 4.2b") is publicly exposed in the Collections filter tabs and reachable at `/collections/qa-test-category-4-2b` (empty 0-piece page).
- Several controls look live but do nothing: Collections **Sort**, **sub-category chips**, **Load more**; admin Categories **Drag to reorder** and disabled "+ Add sub-category".
- Admin Add/Edit product forms still display bracketed placeholder copy (`[PRODUCT NAME HERE]`, `[PRICE HERE]`, `[AVAILABILITY HERE]`, `[CATEGORY HERE]`, etc.).

All of the above are listed with evidence below. Everything in **Verified Features** passed.

---

## Static Analysis (Step 1)

Grep scope: `src/` (`*.ts`, `*.tsx`), plus `public/` asset listing.

| Pattern | Result |
|---|---|
| `\[.*\]` (any bracket pair) | 477 matching lines — overwhelmingly TypeScript arrays, tuple types, route params, regexes and test labels. Meaningful placeholder tokens isolated below. |
| Uppercase placeholder tokens `\[[A-Z][A-Z0-9 _&/'\.,-]*\]` | **37 occurrences, 21 distinct tokens, 12 files** |
| `TODO` / `FIXME` / `HACK` | **0 occurrences** |
| `placeholder="` attributes | **24 occurrences** (most are specific UX hints, e.g. "Search by name or description", "you@example.com", "+254 XXX XXX XXX"; no generic "Enter text". Exceptions: 4 bracketed placeholders in `ProductForm.tsx`) |
| `href="#"` | **0 real occurrences** (one explanatory comment in `src/components/product/RelatedProducts.tsx:13`) |
| `onClick={() => {}}` | **0 occurrences** |

### Placeholder tokens found in `src/` (37 occurrences / 21 distinct)

| Token | Count | Where |
|---|---|---|
| `[PRICE HERE]` | 4 | `src/config/site.ts` related config / `ProductCard.tsx:44`, `ProductForm.tsx:253,268`, `ProductInfo.tsx:75` |
| `[IMAGE CAPTION HERE]` | 4 | `ValuesOrShowroom.tsx:11,62`, `Craftsmanship.tsx:10,33` |
| `[EFFECTIVE DATE HERE]` | 4 | `TermsContent.tsx:24,108`, `PrivacyContent.tsx:33,116` |
| `[PRODUCT NAME HERE]` | 3 | `ProductCard.tsx:43`, `ProductInfo.tsx:26`, `ProductForm.tsx:190` |
| `[XX]` | 2 | `collections/page.tsx:41` comment, `CollectionsToolbar.tsx:130` |
| `[WHATSAPP HERE]` | 2 | `site.ts:44`, `ProductInfo.tsx:45` comment |
| `[STATUS HERE]` | 2 | `enquiry-status-select.tsx:17` comment, `:82` option label |
| `[CATEGORY HERE]` | 2 | `ProductInfo.tsx:60`, `ProductForm.tsx:352` option label |
| `[AVAILABILITY HERE]` | 2 | `ProductInfo.tsx:81`, `ProductForm.tsx:321` option label |
| `[VALUE HERE]` | 1 | `ProductDetails.tsx:87` |
| `[PRIVACY POLICY CONTENT HERE]` | 1 | `PrivacyContent.tsx:13` comment |
| `[PHONE HERE]`, `[EMAIL HERE]`, `[ADDRESS HERE]`, `[HOURS HERE]` | 4 | `src/config/site.ts:35-45` fallbacks |
| `[FACEBOOK URL HERE]`, `[INSTAGRAM URL HERE]`, `[LINKEDIN URL HERE]` | 3 | `src/config/site.ts:48-50` — rendered in the Footer |
| `[OLD PRICE HERE]` | 1 | `ProductCard.tsx:45` |
| `[DESCRIPTION HERE]` | 1 | `ProductForm.tsx:225` placeholder |
| `[DELIVERY INFO HERE]` | 1 | `ProductInfo.tsx:165` — rendered on every product page |

### `public/` assets

- **29** `public/images/stitch-*.webp` reference/export screenshots (~595 KB total) have **no reference in `src/`**.
- `public/images/logo-foshan.webp` and `public/images/contact-map.webp` also have **no reference in `src/`** (the site uses `foshan_logo_mark_transparent.png` and an OpenStreetMap iframe).
- Five default boilerplate SVGs remain: `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` — none referenced.
- Product catalogue/seed images (`furniture-product-01…12.webp`, etc.) are referenced via fallback grids/data and are legitimate.

---

## Critical Issues

> Broken flows, 500 errors, auth failures — must fix before launch.

### C-1. WhatsApp enquiry links target an invalid `wa.me` number (local format with leading `0`)

- **Observed on:** Home (`Enquire on WhatsApp` in the showroom strip + floating WhatsApp button), Product Detail (`Enquire on WhatsApp`), Contact (`Chat on WhatsApp`), every public page (floating button).
- **Actual hrefs:** `https://wa.me/0738613981?text=...` (all four CTAs).
- **Cause:** the live `site_settings.whatsapp` value is `"0738613981"` and the UI builds the link by stripping non-digits only (`replace(/[^0-9]/g, "")`), with no international-format normalisation (`src/components/contact/ContactInfo.tsx`, `src/components/product/ProductInfo.tsx`, `src/components/home/ContactStrip.tsx`, `src/components/layout/WhatsAppButton.tsx`, fallback `src/config/site.ts:44`).
- **Impact:** `wa.me` requires a full international number without leading zeros (e.g. `254738613981`). WhatsApp Click-to-Chat rejects local-format numbers, so the primary enquiry route advertised by DESIGN.md §8 is broken until the stored number (or normalisation) is corrected. **Do not fix by editing production settings during this sweep — owner action required.**

---

## Major Issues

> Placeholder data visible to users, broken images, non-functional buttons — should fix before launch.

### M-1. Bracketed placeholders visible on public pages

Visited live and confirmed in rendered text:

| Page | Visible text | Source |
|---|---|---|
| Product Detail (`/products/sofa` and all products) | `[DELIVERY INFO HERE]` in the delivery info box under the CTAs | `src/components/product/ProductInfo.tsx:165` |
| About (`/about`) | `[IMAGE CAPTION HERE]` under both editorial images (Craftsmanship + "Experience the finishes in person" showroom image) | `src/components/about/Craftsmanship.tsx:33`, `src/components/about/ValuesOrShowroom.tsx:62` |
| Privacy Policy (`/privacy`) | `Last updated: [EFFECTIVE DATE HERE]`; `[to be added by owner]` (company registration number); `[contact details supplied via admin Settings]` in the contact clause | `src/components/legal/PrivacyContent.tsx:46,95,116` |
| Terms and Conditions (`/terms`) | `Last updated: [EFFECTIVE DATE HERE]`; `[to be added by owner]` (company registration number) | `src/components/legal/TermsContent.tsx:40,108` |

### M-2. Footer social icons are broken links pointing to bracketed placeholders

- Footer links on `/privacy`, `/terms`, Home (and all public pages) carry `href="[INSTAGRAM URL HERE]"`, `href="[FACEBOOK URL HERE]"`, `href="[LINKEDIN URL HERE]"` (`src/components/layout/Footer.tsx:139,161,181`, values from `src/config/site.ts:48-50`).
- `site_settings` has no social columns; the admin Settings "Social links" fieldset is rendered disabled with example placeholders (`src/components/admin/settings-form.tsx:227-266`, flagged `NEEDS-BACKEND` in the code comment). Clicking any footer social icon navigates to a relative invalid route (404) instead of opening a social profile.
- Footer text links (All Furniture, Home/Office/Outdoor categories, Home, About, Contact, Privacy, Terms) all resolve correctly.

### M-3. Pre-existing test category exposed on the public Collections screen

- `QA Test Category 4.2b` is rendered as a public filter tab on `/collections` and its route `/collections/qa-test-category-4-2b` returns 200 (empty state: "0 pieces / No pieces to show yet"). Screenshot: `p10-02b-empty-test-category.png`.
- It is real leftover QA data in `public.categories`, not created by this sweep. It should be removed/renamed before launch.
- (A second pre-existing test row, draft product `QA Test Product (p3.7)`, is admin-only and listed under Minor.)

### M-4. Non-functional catalogue controls (Sort, sub-category chips, Load more)

- **Sort dropdown** (`CollectionsToolbar.tsx`): selecting "Price L-H" changes the trigger label from "Featured" to "Price L-H" but leaves the product order unchanged (verified: order `dining-table, bed, office-chair, outdoor-lounge, conference-table, sofa` before and after; 6 items, 5 slots with prices). The shadcn `Select` is uncontrolled/static — options are `Featured`, `Price L-H`, `Price H-L`, `Newest`, none wired.
- **Sub-category chips** (`SubCategoryChips.tsx`): `All items`, `Living room`, `Bedroom`, `Executive`, `Dining`, `Balcony` are `<button>` elements with no `onClick` handler; clicking "LIVING ROOM" changes neither the grid nor the count and `aria-pressed` stays as initially rendered (All items active).
- **Load more** (`LoadMoreButton.tsx`): button has no handler.
- All three are documented as deferred (`docs/TASKS.md §6`, code comments), but they are user-visible affordances that appear functional and do nothing.

### M-5. Admin Categories "Drag to reorder" / "+ Add sub-category" are inert

- The hierarchy card displays "Drag to reorder" with grip icons but no drag/reorder implementation exists (`src/components/admin/categories-hierarchy.tsx:25-29,114`). "+ Add sub-category" per-row shortcuts are disabled (`DisabledAction`).
- (Phase 9.6a delete modal itself works; verified below.)

### M-6. Admin Add/Edit product form shows bracketed placeholder defaults

- Add product form renders `[AVAILABILITY HERE]` and `[CATEGORY HERE]` as the default (empty) option labels, and input placeholders `[PRODUCT NAME HERE]`, `[DESCRIPTION HERE]`, `[PRICE HERE]` (×2) — live in `ProductForm.tsx:190,225,253,268,321,352`; visible in screenshot `p10-10b-admin-add-product.png`.
- On Edit, `[AVAILABILITY HERE]` / `[CATEGORY HERE]` remain in the option lists; real selected values (e.g. "In stock", "Home Furniture") render correctly.

---

## Minor Issues

- **Address formatting (data):** live address reads `Kongwea,Kengeleni Opposite Fayaz bakery` — missing space after the comma and inconsistent capitalisation. Displayed on Home strip, Contact, About card and Footer. Not edited (production data).
- **Search copy vs behaviour:** the `/search` empty prompt says "Type to search our catalogue", but search only runs after pressing Enter / submitting the GET form; there are no live results while typing. Functionally search works (see Verified). Consider rewording the hint or adding live submit.
- **Product gallery thumbnails untestable with live data:** every published product has exactly 1 `product_images` row (`image_rows = 1` for all 7 live products), so `ProductGallery` renders the single hero with no thumbnail strip or arrows; the thumbnail-swap implementation exists (`ProductGallery.tsx`) but cannot be exercised on current catalogue data.
- **Related products count:** "You may also like" on `/products/sofa` renders 2 pieces (Dining Table, Bed) — below DESIGN.md §8's 3–4 because only 3 published pieces share Home Furniture. Data-driven, not a code failure.
- **Product detail secondary CTA does not pre-fill the product:** "Send an enquiry" links to `/contact#enquiry-form` only (no `?product=` pre-selection). Acceptable per "link to /contact" check, but pre-filling the product dropdown would be a better experience.
- **Recycled lifestyle imagery/copy:** `ProductDetails` always renders the same two static lifestyle photos (`product-lifestyle-01/02.webp`) and a generic second paragraph mentioning "natural weaves and sustainably sourced timber finishes" for every product regardless of material/category.
- **Pre-existing QA rows in admin:** draft product `QA Test Product (p3.7)` (no image) and two old test enquiries (`QA Test 7.1b`, `Dashboard Proof Test`) remain. Not deleted by this sweep (only the sweep's own enquiry was allowed to be removed). Test data should be purged before launch.
- **Unused public assets:** 29 `stitch-*.webp` files (~595 KB), `logo-foshan.webp`, `contact-map.webp`, and 5 boilerplate SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) have no references in `src/` and can be removed/reduced for bundle/repo hygiene.
- **Admin placeholder labels:** `enquiry-status-select.tsx:82` still carries `[STATUS HERE]` as the empty option (not displayed with a real selection), consistent with the other DESIGN §11 placeholders.

---

## Verified Features (Passing)

### Static
- `pnpm exec tsc --noEmit` → 0; `pnpm lint` → 0; `pnpm build` → 0 (35/35 pages) earlier in the session's baseline; no code files were modified during this QA sweep.
- 0 `TODO` / `FIXME` / `HACK`, 0 `href="#"`, 0 empty `onClick={() => {}}`.
- 0 placeholder-like brackets in rendered Home, Collections (main/all/home/qa-empty), Search (results + empty), Contact and Admin pages checked; brackets found only where listed in Critical/Major.

### Public site
- **Home `/`** (HTTP 200): hero, 3 category tiles, Featured Pieces (4 cards), brand statement, showroom/contact strip, footer, header and floating WhatsApp button all render. 11 images, **0 broken**, every image `naturalWidth > 0`. Hero CTA "Explore the collection" → `/collections` (wired). Header/footer links resolve.
- **Collections `/collections`** (200): 6 published products in 3-column grid; category chips navigate correctly (`Home Furniture` → `/collections/home` showing 3 pieces: Dining Table, Bed, Sofa; All → back; empty category page renders clean empty state). Product card "Read more" navigates to `/products/dining-table` (200). *Sort/sub-category/load-more are non-functional — see M-4.*
- **Product Detail `/products/sofa` & `/products/dining-table`** (200): real name, category, price + struck old price, availability, descriptions, 5 specification rows (Dimensions, Material, Colour, Seating Capacity, Finish), related row, 2 JSON-LD blocks (Organization + Product with KES 485000 / InStock), canonical URL; "Enquire on WhatsApp" href present (broken number issue C-1); "Send an enquiry" → `/contact#enquiry-form`; `[DELIVERY INFO HERE]` placeholder noted (M-1); gallery shows single hero because product has 1 image.
- **Search `/search`** (200): typing `table` + Enter → `/search?q=table` returns 3 matching products (Conference Table, Dining Table, Office Chair) as ProductCards. `xyznonexistent` → "No pieces match 'xyznonexistent'" empty state with "Back to Collections" → `/collections`.
- **About `/about`** (200): story, craftsmanship, values and "Visit or enquire" card. Visit card shows **real DB values** — Address `Kongwea,Kengeleni Opposite Fayaz bakery`, Opening Hours `8:30am-5:30pm`, Phone `0738613981`, Email `foshanfurniture168@gmail.com` (no `[ADDRESS HERE]`/`[PHONE HERE]` etc.). 5 images, 0 broken, all have alt text. No map on About (map lives on Contact); `[IMAGE CAPTION HERE]` ×2 noted (M-1).
- **Contact `/contact`** (200): real showroom details; OpenStreetMap iframe for Mombasa renders (`title="OpenStreetMap showing Mombasa, Kenya"`, height 367px); 0 broken images; form labels present; honeypot `website` hidden. **Submission test:** filled Name `QA User`, Phone `1234567890`, Message `Test inquiry from QA sweep`, checked consent, left honeypot empty, clicked **Send enquiry** → redirected to `/enquiry-confirmation` ("Thank you, we have received your enquiry / Our team will get back to you shortly", CTA "Continue browsing", "Chat on WhatsApp", suggested pieces). Enquiry created in `public.enquiries` with id `66b2a416-2dd5-48d9-9e8d-c30277906917`, status `new`, interest `General Enquiry`. Confirmation route is `/enquiry-confirmation` (not `/enquiry/confirmation`).
- **Legal `/privacy`, `/terms`** (200): full policy/terms content renders with sticky TOC; Scroll works. Footer Privacy/Terms links resolve to these pages. Placeholders noted in M-1; footer social links noted in M-2.
- **Mobile 390×844 overflow check:** `documentElement.scrollWidth === window.innerWidth` on `/`, `/collections`, `/products/sofa`, `/search?q=table`, `/about`, `/contact`, `/privacy`, `/terms` — no horizontal scroll.
- **Public route status:** all tested public routes return HTTP 200. Unauthenticated `curl` requests to `/admin/*` routes return 307 (redirect to login) — expected auth gate, confirmed not an error.
- **Console:** 0 application console errors across the whole sweep. (Browser console contains only pre-existing `_next/hmr` WebSocket `ERR_CONNECTION_REFUSED` noise from an earlier dev-server restart; all 16 remaining error entries were HMR connection retries, 0 non-HMR errors.)

### Admin panel (authenticated session, nothing saved except the sweep enquiry delete)
- **Dashboard `/admin/dashboard`**: real counts — Total products **7**, Published **6**, Drafts **1**, New enquiries **3** (after test enquiry) and **2** after deletion — matching DB (`live_products=7, published=6, drafts=1, enquiries=2` post-cleanup). Recent enquiries showed `QA User` before deletion; no `[oo]`/bracket placeholders.
- **Products `/admin/products`**: 7 rows visible (6 published + draft `QA Test Product (p3.7)`) with thumbnail, name, category, price, status, availability, Edit/Delete. **Add Product** (`/admin/products/new`) loads with form + Images section (`Add images`, file input) — inspected only, **not saved**. **Edit** (`/admin/products/edit/aa8b4ab6-…e41f73b5f02e`, Sofa) loads with real values and existing image in the Images section — inspected only, **not saved**. Placeholder labels noted in M-6.
- **Categories `/admin/categories`**: hierarchy renders 4 top-level categories with slugs/sort order and Rename/Delete/"+ Add sub-category". Clicking **Delete** on Home Furniture opens the "Delete this category?" modal: "This category has 5 products. Choose where to move them before deleting." with **Move products to** dropdown options (`Select a category`, `QA Test Category 4.2b`, `Office Furniture`, `Outdoor & More`). Cancelled via Cancel — **no deletion performed**. Inert drag/add-sub-category noted in M-5.
- **Enquiries `/admin/enquiries`**: list shows `QA User` + 2 existing rows; clicking the QA User row (not a control) selected it (`?view=66b2a416-2dd5-48d9-9e8d-c30277906917`) and the detail panel populated with real data (name `QA User`, phone `1234567890`, email `—`, product `General Enquiry`, message `Test inquiry from QA sweep`, status selector; **no** `[CUSTOMER NAME HERE]` or any brackets; URL unchanged when clicking Delete). Trash icon → confirm dialog "Delete this enquiry? / This cannot be undone." → **Delete** → row removed; after reload 3 → **2 enquiries** (`QA Test 7.1b`, `Dashboard Proof Test`). No status select or row-click hijack.
- **Settings `/admin/settings`**: form fields populated with real DB values — Address `Kongwea,Kengeleni Opposite Fayaz bakery`, WhatsApp `0738613981`, Phone `0738613981`, Email `foshanfurniture168@gmail.com`, Opening hours `8:30am-5:30pm`. Social links fieldset is disabled (known gap, M-2). **Save was never clicked.**

### Cleanup (Step 4)
- Test enquiry `66b2a416-2dd5-48d9-9e8d-c30277906917` (`QA User`) created through the public form and **deleted through the admin trash + confirm flow**. DB verification: `enquiries = 2`, `qa_rows (name = 'QA User') = 0`.
- No test products or categories were created by the sweep (`live_products = 7`, `categories = 4` unchanged; existing QA rows are pre-existing data, listed in M-3/Minor).
- No settings or production data changed; no saves triggered.

---

## Screenshots

All captured during this sweep under `docs/test-reports/`:

| Path | Shows |
|---|---|
| `docs/test-reports/p10-01-home.png` | Home full page (hero, tiles, featured, brand statement, contact strip, footer) |
| `docs/test-reports/p10-02-collections.png` | Collections toolbar + grid |
| `docs/test-reports/p10-02b-empty-test-category.png` | Public QA Test Category 4.2b empty page (M-3 evidence) |
| `docs/test-reports/p10-03-product-detail.png` | Product Detail (Sofa) full page — shows `[DELIVERY INFO HERE]` |
| `docs/test-reports/p10-04-search-table.png` | Search results for `table` |
| `docs/test-reports/p10-04b-search-empty.png` | Search empty state for `xyznonexistent` |
| `docs/test-reports/p10-05-about.png` | About full page — real Visit card, `[IMAGE CAPTION HERE]` |
| `docs/test-reports/p10-06-contact.png` | Contact page with real details, OSM map, form |
| `docs/test-reports/p10-07-confirmation.png` | Enquiry confirmation page after submitting the test enquiry |
| `docs/test-reports/p10-08-privacy.png` | Privacy Policy — `[EFFECTIVE DATE HERE]` visible |
| `docs/test-reports/p10-09-admin-dashboard.png` | Admin Dashboard with stats + QA User recent enquiry |
| `docs/test-reports/p10-10-admin-products.png` | Admin Products list (7 rows) |
| `docs/test-reports/p10-10b-admin-add-product.png` | Admin Add Product form (placeholder labels) |
| `docs/test-reports/p10-11-admin-edit-product.png` | Admin Edit Product (Sofa) with Images section |
| `docs/test-reports/p10-12-admin-category-delete-modal.png` | Categories Delete modal with Move products dropdown |
| `docs/test-reports/p10-13-admin-enquiry-detail.png` | Enquiry detail panel populated with QA User data |
| `docs/test-reports/p10-14-admin-enquiry-delete-confirm.png` | Enquiry delete confirmation dialog |
| `docs/test-reports/p10-15-admin-enquiries-after-delete.png` | Enquiries list after deletion (2 rows) |
| `docs/test-reports/p10-16-admin-settings.png` | Admin Settings form populated with real values (no save) |

---

## Recommended Fix Order Before Launch

1. **C-1:** store/normalise the WhatsApp number to international format (`254738613981`) in Settings / `NEXT_PUBLIC_WHATSAPP_NUMBER`, or normalise local `0…` numbers to `254…` in the WhatsApp link builder.
2. **M-1:** replace `[DELIVERY INFO HERE]`, `[IMAGE CAPTION HERE]`, `[EFFECTIVE DATE HERE]`, `[to be added by owner]` and `[contact details supplied via admin Settings]` with owner-supplied copy (or hide the delivery/caption blocks until supplied).
3. **M-2:** wire real social URLs (currently no DB columns; social fieldset disabled) or hide footer social icons until profiles exist.
4. **M-3 / QA cleanup:** delete or rename `QA Test Category 4.2b`, `QA Test Product (p3.7)`, and the two old test enquiries before launch.
5. **M-4 / M-5:** implement or temporarily hide/disable Sort, sub-category chips, Load more and the "Drag to reorder" affordance.
6. **M-6:** replace admin form bracket placeholders with real UX placeholder text (e.g. "Product name", "Select availability").
7. Minor items: fix address typography, reword search hint, populate product gallery images, prune unused public assets.
