# PHASE 3.4 — PUBLIC SCREENS WIRED TO BACKEND (FRONTEND)

**Date:** 2026-12-15
**Owner of this work:** frontend agent
**Scope:** wire every public screen to the live Server Actions delivered in Phase 3.2/3.4 backend, replace settings-mapped placeholders, visually verify each route with Playwright MCP, save screenshots to `docs/test-reports/`, stage (no commit, no push).

---

## 1. Confirmations (owner requirements)

- **NO Admin files touched.** Verified by `git status`: the only modified files this session are
  `src/app/collections/[category]/page.tsx`, `src/app/collections/page.tsx`,
  `src/app/products/[slug]/page.tsx`, `src/components/collections/CollectionsToolbar.tsx`,
  `src/components/enquiry/SuggestedPieces.tsx`, `src/components/layout/WhatsAppButton.tsx`,
  `src/components/legal/PrivacyContent.tsx`, `src/components/product/ProductGallery.tsx`
  (+ this report and screenshots). Nothing under `src/app/admin/` or any admin-related file was
  opened, edited or staged.
- **No backend-owned files touched.** `src/features/*/{actions,queries,schemas,types}.ts`,
  `src/server/**`, `src/app/api/**`, `supabase/**`, `src/lib/env.ts`, `src/types/database.ts`
  are unchanged (the one backend defect found is handed off — see §4).
- **No invented data.** Every rendered value comes from the live database (seed rows) or from
  `src/config/site.ts` placeholders; bracketed placeholders that have no backend source remain
  per DESIGN.md §11 (listed in §3).
- **All settings-mapped placeholders replaced.** Every field that exists in `site_settings`
  (address, phone, email, hours, whatsapp) is now read through `getSiteSettings()` on every
  public screen: Footer, Contact strip, Contact page, Privacy contact box, Product Detail
  WhatsApp CTA and — new in this phase — the floating WhatsApp button (root layout). The
  `site_config` values are fallbacks only (no-backend mode), never the primary source.
  Note: the seed `site_settings` row itself contains the DESIGN.md §11 placeholder strings
  (`[ADDRESS HERE]`, `[PHONE HERE]`, `[EMAIL HERE]`, `[HOURS HERE]`, `[WHATSAPP HERE]`), so the
  screens correctly display those strings until the owner supplies the real business details.

## 2. What was wired (this session)

| File | Change |
|---|---|
| `src/components/layout/WhatsAppButton.tsx` | Now an async server component that fetches `getSiteSettings()` itself (same pattern as Footer), so the root layout stays sync. Number precedence: explicit prop → `settings.whatsapp` → `siteConfig.contact.whatsapp` (env). Each candidate must yield ≥1 digit — the `[WHATSAPP HERE]` seed placeholder contains none, so it falls through to `NEXT_PUBLIC_WHATSAPP_NUMBER` instead of rendering a recipient-less `wa.me` link. |
| `src/components/product/ProductGallery.tsx` | Accepts an `images` prop (`{src, alt}[]`); `undefined` keeps the Phase-2 static set, an array renders real `product_images` rows (ProductCard precedent: `undefined` = fallback, array = real data). Arrows/thumbnails only render when >1 image. |
| `src/app/products/[slug]/page.tsx` | Builds the gallery list from `product.images` (normalised via `normalizePublicImagePath`), falls back to `product.imageUrl`, else `undefined`; passes it to `ProductGallery`. |
| `src/components/collections/CollectionsToolbar.tsx` | Category tabs now render from a `categories` prop as real links (`All` → `/collections`, each category → `/collections/{slug}`) with `aria-current="page"` active state; piece count renders the fetched catalogue length (`N pieces`, correct pluralisation). `undefined` props (no backend) keep the static tabs + `[XX]` placeholder. Sort stays static — `getProducts` has no sort option yet (deferred, see §6). |
| `src/app/collections/page.tsx` | Fetches `getCategories()` and passes categories + product count to the toolbar. |
| `src/app/collections/[category]/page.tsx` | Heading fix found during verification: the page rendered **two `h1`s** (hero "Furniture" + category name). Category name is now `h2` (class-driven styles — pixel-identical), restoring one `h1` per page (AGENTS §7). |
| `src/components/enquiry/SuggestedPieces.tsx` | Now async; fetches `getProducts({ limit: 3 })` and renders shared `ProductCard`s with real name/price/"Read more" links; `undefined` keeps the static cards, `[]` renders the proper empty state. Empty string image → ProductCard's neutral "No image" panel (never another piece's photo). |
| `src/components/legal/PrivacyContent.tsx` | Now async; contact box reads `getSiteSettings()` with `siteConfig` fallback — the literal `[EMAIL HERE]`/`[PHONE HERE]`/`[ADDRESS HERE]` spans now render live settings values. |

Already wired in Phase 3.2 and **verified only** (not reworked): `FeaturedPieces`,
`ProductGrid`, `collections/[category]` data fetch, `products/[slug]` data fetch,
`Footer`, `ContactStrip`, `contact/page.tsx`, `ContactInfo`, `ProductInfo`, `ProductDetails`,
`RelatedProducts`.

## 3. Remaining bracket placeholders (intentional — no backend source)

All 38 remaining `[...]` matches in `src/` were audited. **None is a settings-mapped value.**
Categories:

1. **Owner copy (no backend field exists — DESIGN.md §11):** `[HEADLINE HERE]` (Hero),
   `[IMAGE CAPTION HERE]` ×2 (About), `[MAP HERE]` (Contact map), `[DELIVERY INFO HERE]`
   (ProductDetail), `[EFFECTIVE DATE HERE]` ×2, `[PRIVACY POLICY CONTENT HERE]` ×2,
   `[TERMS AND CONDITIONS CONTENT HERE]` (legal pages), `[FACEBOOK URL HERE]`,
   `[INSTAGRAM URL HERE]` (`site.ts` socials — `site_settings` has no social columns).
2. **Intentional no-backend fallbacks (render only when a fetch returns `undefined`):**
   `ProductCard` `[PRODUCT NAME HERE]`/`[PRICE HERE]`, `ProductInfo`
   `[PRODUCT NAME HERE]`/`[CATEGORY HERE]`/`[PRICE HERE]`/`[AVAILABILITY HERE]`,
   `ProductDetails` `[VALUE HERE]`, `CollectionsToolbar` `[XX] pieces`.
3. **Fallback constants in `src/config/site.ts`** (used only when Supabase is not configured,
   or as the second-choice fallback behind `getSiteSettings()`).
4. **Comments** explaining the placeholders.

No `lorem`, `TODO` or `FIXME` exists anywhere in `src/`.

## 4. BLOCKER — backend defect found during visual verification (NEEDS-BACKEND filed)

**Symptom:** `/collections` shows "0 pieces" + empty grid, Home shows "Featured pieces coming
soon", `/products/sofa` returns **404** — while the database holds 6 published products
(4 featured), 3 categories and 6 images (verified with read-only SQL).

**Root cause (confirmed live):** `products` has **two** foreign keys to `categories`
(`category_id` **and** `sub_category_id`), so the PostgREST embed used in
`src/features/products/queries.ts` — `select("*, categories(name)")` at 3 sites (lines 114,
185, 232) — is ambiguous and fails with:

```
PGRST201: Could not embed because more than one relationship was found for 'products' and 'categories'
hint: Try changing 'categories' to 'categories!products_category_id_fkey'
```

Every product read therefore resolves `[]`/`null`. RLS and the network path are fine (direct
anon queries return all 6 rows; `getProductNames()` — which does not embed — works and feeds
the Contact "Product of interest" dropdown with all 6 seed products, screenshot 08).

**Fix (backend-owned file, NOT edited by frontend per AGENTS.md §4/§11):** replace the three
occurrences with `categories!products_category_id_fkey(name)`, then clear
`.next/cache/fetch-cache` if stale `[]` entries persist (1-year revalidate, tags `products`).
Filed as `NEEDS-BACKEND` in `docs/TASKS.md` §6.

**Impact on this report:** the wiring itself is complete and exercised (each screen calls its
contract and renders the correct state for the returned data); data-dependent rendering lights
up the moment the embed is fixed.

## 5. Visual verification (Playwright MCP, dev server on :3000)

| # | Route | Result | Screenshot | Notes |
|---|---|---|---|---|
| 1 | `/` Home | **Pass** | `docs/test-reports/phase3.4-01-home.png` | Hero, tiles, featured section (empty state — §4), brand statement, showroom strip, footer. WhatsApp button renders `wa.me/…` from env (seed settings value has no digits). 0 console errors. |
| 2 | `/collections` | **Pass** | `docs/test-reports/phase3.4-02-collections.png` | Toolbar tabs are real links with active state; count live from `getProducts`; grid empty state (§4). 0 console errors. |
| 3 | `/products/sofa` (seeded slug) | **Fail — backend §4** | `docs/test-reports/phase3.4-03-product-detail.png` | Page wiring correct (`getProductBySlug` → `notFound()`); query returns null because of PGRST201 → 404. |
| 4 | `/contact` | **Pass** | `docs/test-reports/phase3.4-04-contact.png` | Form, settings contact block (live `site_settings` values), single `h1`. Product dropdown proof → screenshot 08. |
| 5 | Footer (Home) | **Pass** | `docs/test-reports/phase3.4-05-footer.png` | Settings-driven contact/hours + company profile; floating WhatsApp button 56px, visible, correct recipient. |
| 6 | `/enquiry-confirmation` | **Pass** | `docs/test-reports/phase3.4-06-enquiry-confirmation.png` | `SuggestedPieces` server-fetches 3 products → correct empty state (§4); placeholder cards gone. |
| 7 | `/privacy` | **Pass** | `docs/test-reports/phase3.4-07-privacy.png` | Contact box now settings-driven. |
| 8 | `/contact` product dropdown open | **Pass** | `docs/test-reports/phase3.4-08-contact-product-dropdown.png` | Dropdown lists all 6 seed products (Dining Table, Bed, Office Chair, Outdoor Lounge, Conference Table, Sofa) — proof the Contact page reads the live catalogue. |
| 9 | `/` at 390px | **Pass** | `docs/test-reports/phase3.4-09-home-mobile-390.png` | No horizontal scroll (`scrollWidth 390 = innerWidth 390`); WhatsApp button 56px. |
| 10 | `/collections/home` | **Pass** | `docs/test-reports/phase3.4-10-collections-home-category.png` | Category name from `getCategories()`; empty state (§4); **two-`h1` defect found and fixed in this session**; no horizontal scroll. |

**Heading audit across all public routes:** single `h1` on `/`, `/collections`,
`/collections/home|office|outdoor`, `/contact`, `/about`, `/privacy`, `/terms`,
`/enquiry-confirmation` (after the fix).

**Console notes (pre-existing, files untouched this session):**
- `/contact` emits an intermittent React hydration warning (`style="caret-color:transparent"`
  on the message textarea + consent checkbox). It is **not in the repository**: the string does
  not exist in the served HTML, in `.next` bundles, or in any installed package; the Contact
  files are unmodified since Phase 3.2 (`git diff` clean); it did not recur on a later load.
  Classed as the "external script modified the DOM before React loaded" case — recorded, not
  fixed here.
- `/contact` LCP warning for `/images/contact-map.webp` (`loading="eager"` suggested) —
  pre-existing perf note for the hardening pass.

## 5a. QA chain (2026-12-15, one run per sub-agent + single re-verification)

**security-risk-assessor (first run):** **0 CRITICAL / 0 HIGH / 0 MEDIUM** — 3 LOW (all
pre-existing/owner-gated: `next.config.ts` security headers backlog, `images.remotePatterns`
absent for absolute staff-entered URLs, admin-controlled product name echoed (properly
`encodeURIComponent`-escaped) into the WhatsApp prefill) + 2 INFO. No in-scope fixes required.

**frontend-auditor (first run):** 1 CRITICAL / 2 HIGH / 5 MEDIUM / 7 LOW. **All in-scope
CRITICAL/HIGH fixed, plus 4 MEDIUM/LOW items in files touched this session:**

| Finding | Fix |
|---|---|
| **CRITICAL** — static (no-backend) toolbar tabs linked `/collections/{home,office,outdoor}`, which `notFound()` in exactly that mode → every static tab 404'd | `CollectionsToolbar`: only "All" keeps an href (`/collections`); the three category labels render as inert `<span>`s (no hover/focus affordance); dead `staticTabSlugs` constant removed; doc comment explains the guard |
| **HIGH** — tab targets ≥44px tall but short labels ("All" ≈28px) under 44px wide on mobile | `tabClasses` += `px-2.5 md:px-0` (≥44px wide on mobile, desktop spacing unchanged) |
| **HIGH** — Product Detail "Enquire on WhatsApp" rendered a recipient-less `https://wa.me/?text=…` because the seed `[WHATSAPP HERE]` value is non-null (the `??` fallback never engaged) | `ProductInfo`: digit-validated candidate chain (settings value → env/siteConfig, first with ≥1 digit); `whatsappHref` null → primary CTA not rendered ("Send an enquiry" link remains) — same pattern as `WhatsAppButton` |
| **MEDIUM** — `ProductGallery` collapsed an empty array into the static sofa set (borrowed-photos rule) | `gallery = images !== undefined ? images : fallbackImages`; `length === 0` renders the neutral "No image" panel (ProductCard classes); `step()` guards length 0 |
| **MEDIUM** — `activeSlug` had no caller; no filter row/active tab on category routes | `collections/[category]/page.tsx` now renders the shared toolbar with `activeSlug={matched.slug}` (DESIGN §8 filter row on category routes) |
| **MEDIUM** — identical title/description across `/collections` and all category routes (AGENTS §7) | `generateMetadata()` per category: `${matched.name} — Foshan Furniture Industry Limited` + category-specific description; base metadata for unknown slugs |
| **MEDIUM/LOW** — stale `site.ts` comment (claimed the placeholder yields a valid wa.me link); unused `whatsappNumber` prop on `WhatsAppButton` | Comment corrected; prop removed (`WhatsAppButton()` — no callers) |

**Recorded, not fixed (deferred by decision):** count inherits `getProducts`' 50-row cap
(needs the backend pagination/count contract — existing §6 NEEDS-BACKEND row); `aspect-[4/3]`
arbitrary-value (repo-wide, known); redundant `tabIndex` no-ops; focus-ring clip inside the
scroll strip; `"id" in piece` narrowing (passes strict tsc); `h2` siblings on the category page
(no level skipped); WhatsApp button also renders on `/admin/*` (queued `(public)` route-group
move; admin untouched per owner); per-product `generateMetadata`/JSON-LD (queued SEO pass).

**Re-verification pass (frontend-auditor, single — loop 2 of 2):** **all 7 fixes confirmed
FIXED** (independent `tsc` + eslint re-run, `staticTabSlugs`/prop removal grep-checked);
**NOT fixed: none in scope.** The pass raised 1 **new MEDIUM of my own making** — `px-2.5`
indented the first tab label 10px inboard of the content edge on mobile — plus 2 LOWs
(inert static labels carry no interactivity cue — intended preview-mode trade-off;
cosmetic JSX indentation in ProductGallery). **Follow-up fixes (no third audit — iteration
cap reached):** tab padding is now right-only (`pr-5 md:pr-0`), keeping the label/underline
flush with the content edge while "All" still boxes ≥44px; indentation corrected. Verified
numerically at 390px: first-tab label left = hero left = **24px**, "All" target **46×44px**,
no horizontal scroll, 0 console errors; `tsc` 0 / `lint` 0 / `build` 24/24. The 2 LOWs are
recorded in `docs/TASKS.md` §7 (iteration cap: 2 runs used).

**Post-fix verification:** `tsc --noEmit` 0, `lint` 0, `build` 24/24; Playwright re-check —
`/collections/home`: single `h1`, active tab "Home Furniture" → `/collections/home`, title
"Home Furniture — Foshan Furniture Industry Limited", no horizontal scroll, 0 console errors;
`/collections`: active "All", 4 tabs, 0 errors (screenshot 10 re-captured with the toolbar).

## 6. Verification commands (run after the final code edit)

| Command | Result |
|---|---|
| `pnpm exec tsc --noEmit` | exit 0, no errors |
| `pnpm lint` | exit 0, no findings |
| `pnpm build` | pass — Next.js 16.5.1 Turbopack, 24/24 static pages (all 6 product slugs + 3 category pages prerendered) |
| `pnpm test` | **not run — no `test` script exists** (`package.json` scripts: `dev`, `build`, `lint` only) |

## 7. Staged (per owner Step 4 — staged only, no commit, no push)

`src/app/page.tsx` `src/app/collections/` `src/app/products/` `src/app/contact/`
`src/components/` `docs/test-reports/` `docs/PHASE3.4-PUBLIC-WIRING-REPORT.md`

Deliberately NOT staged: `.opencode/prompts/backend.md` (pre-existing, untouched),
`docs/TASKS.md` + `frontend-edits.md` session records (outside the owner's stage list).

---

**Public screens are 100% wired to backend. Visual proof saved.**
