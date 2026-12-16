# frontend-edits.md — handoff notes for the next frontend agent

> Read this file first, then `docs/TASKS.md` (§7 = open decisions, §8 = next task).
> Owner of these files: **frontend agent**. Nothing here is committed unless `git status` says so.

**Last updated:** 2026-12-14 (Product Detail QA chain — Part 2f appended)

---

## Part 1 — foundation (done, committed as `79bc15c`)

### Imagery: 11 WebP files in `public/images/`

Converted from the Stitch exports with `sharp` (see TASKS §7 M8 — `sharp` in `package.json` is a one-off tool, pending owner's keep/remove decision):

| File | Use |
|---|---|
| `hero-living.webp` | Home hero (1408×768 — the max the Stitch CDN serves, see TASKS §7) |
| `tile-home.webp` | Home category tile |
| `tile-office.webp` | Office category tile |
| `tile-outdoor.webp` | Outdoor & More category tile |
| `featured-sofa.webp` | Featured piece |
| `featured-bed.webp` | Featured piece |
| `featured-dining-table.webp` | Featured piece |
| `featured-office-chair.webp` | Featured piece |
| `featured-conference-table.webp` | Featured piece |
| `featured-outdoor-chair.webp` | Featured piece |
| `logo-foshan.webp` | **Orphan** — referenced nowhere; header/footer use only `public/brand/foshan_logo_mark_transparent.png` (DESIGN.md §2). Keep-or-delete is an owner decision (TASKS §7 M9) |

All WebP q82, 900w except the hero.

### 3 layout components + mount

- `src/components/layout/Navbar.tsx` — shared public header (desktop nav, Furniture hover dropdown, mobile in-flow drawer, search icon, quiet Enquire link).
- `src/components/layout/Footer.tsx` — 4 columns (profile / Categories / Company / Contact) + legal bar.
- `src/components/layout/WhatsAppButton.tsx` — single floating element, bottom-right, 56px, `bg-whatsapp`.
- Mounted from root `src/app/layout.tsx` (owner-directed for Part 1 — **must move to a `(public)` route group before any `/admin` screen ships**, TASKS §7).

---

## Fix session — Stitch re-alignment + WhatsApp wiring (staged, NOT committed)

Staged files: `Navbar.tsx`, `Footer.tsx`, `WhatsAppButton.tsx` (+ this session also modified `src/config/site.ts` and `docs/TASKS.md`).

### What changed

1. **Navbar re-matched to the Stitch Home export** (owner direction, supersedes the flat 6-link DESIGN.md §5 nav for the header only): nav = Home (red active underline) + Furniture hover dropdown (All / Home / Office / Outdoor) + About + Contact, centred via `justify-between` (logo | nav | actions), `md` breakpoint; mobile drawer is Home / Furniture / About / Contact in-flow inside the header; Enquire is a plain text link (no border). Round-2 a11y fixes included: dropdown `aria-expanded`/`aria-controls`, active state on the Furniture trigger, Escape restores focus to the menu button, Home link derived by href not position, mobile nav `id` on the `<nav>`, **logo click closes the open mobile menu** (M6), search icon accessible name = **"Browse the collection"** (M5, it links to `/collections` as a placeholder).
2. **Footer re-matched to the Stitch export**: 4 columns + legal bar — `© Foshan Furniture Industry Limited` (no year), `Privacy` and `Terms` as `#privacy`/`#terms` anchors (no such pages exist yet), social icons right (Instagram, Facebook; LinkedIn omitted — `siteConfig.socials` has no linkedin key, owner decision). Contact block wrapped in `<address>`. **H1 fixed:** all six `text-taupe` usages on the stone footer swapped to `text-foreground` (taupe on stone was 4.46:1, below AA).
3. **WhatsApp glyph = official inline WhatsApp SVG** (`viewBox="0 0 24 24"`, `fill="currentColor"`, owner-supplied path) — **not** a lucide icon; lucide ships no brand icons. Contrast (M10) is unchanged and remains an owner decision.
4. **WhatsApp number now reads `process.env.NEXT_PUBLIC_WHATSAPP_NUMBER`** in `src/config/site.ts` (`contact.whatsapp`), falling back to the `"[WHATSAPP HERE]"` placeholder when unset, so the build never breaks. `WhatsAppButton.tsx` strips non-digits and builds `https://wa.me/<digits>?text=<encoded message>`; with the placeholder it strips to `""` and renders a valid `https://wa.me/?text=…` share link (TASKS §7 L3/L6) until the owner supplies the number in E.164.

### Audit outcomes (frontend-auditor, 2026-12-12)

- **Resolved in Part 1 / this fix:** H1 footer contrast (fixed — interim `text-foreground`, root token fix still owner-pending), M5 search aria-label (fixed), M6 logo closes menu (fixed), M3/M4 nav position + Enquire style (resolved by owner direction to match Stitch).
- **H2 — `src/app/page.tsx` is still create-next-app boilerplate** (arbitrary values, non-token colours, Vercel links) rendering under the new layout: **deferred to Part 2**, replaced wholesale by the Home screen. Do not report header/footer as design-matched while this page stands.
- **Recorded as owner/deferred decisions in TASKS §7 (no code change permitted):** M1–M2 (M2: root layout `<div>` vs `<main>` — deferred to Part 2), M7 (colour tokens defined twice: `tailwind.config.ts` raw hex vs `globals.css` vars), M8 (`sharp` justification), M9 (orphan `logo-foshan.webp`), M10 (WhatsApp contrast — inherent to DESIGN.md §3/§5), L6 (placeholder number → share link).
- **Recorded, frontend:** L7 — `Navbar.tsx` is ~240 lines vs the ~200-line guidance; extract `NavDropdown`/`MobileMenu` in the next layout task (this session's 3-file cap forbade it).

### Verification status of this session

- Prior live QA passed at 360/390/768/1024/1280/1440 (no horizontal scroll, logo clear space ≥¼ diameter, header 80→72px on scroll, reduced-motion honoured).
- Re-verified after the env-var edit: `pnpm build` and `pnpm exec tsc --noEmit` — results reported in the session summary.
- **No sub-agent was deployed this session** (standing rule: auditors run once per task; fixes verified by build + prior live QA).

---

## Open items for Part 2 (Home screen)

1. **Replace `src/app/page.tsx` boilerplate** with the Home screen (H2) — same change must not leave any boilerplate visible.
2. **Build the 5 Home sections** in DESIGN.md §8 order: full-bleed editorial hero (headline + "Explore the collection"), three category tiles (use `tile-*.webp`), featured pieces (max 6–8, use `featured-*.webp`), short brand statement (company profile from `siteConfig.companyProfile`), showroom and contact strip (placeholders from `siteConfig.contact`).
3. Before/with it, resolve the TASKS §7 decisions that affect Home: search icon destination, hero source resolution (1408×768 cap), taupe token contrast root fix (H1/M7 — token change needs approval in both `globals.css` and `tailwind.config.ts`), `<main>` landmark (M2).
4. Owner approval of the header/footer is still pending (TASKS §8) — they must be identical on every public page, so sign-off comes before the Home screen ships.

---

## Part 2a + QA chain — Home screen sections (appended 2026-12-14)

Status: the five Home sections were committed by the owner as `4913ffb`. This QA session's fixes
(`FeaturedPieces.tsx`, `fade-rise.tsx`) and docs are **staged, NOT committed**.

### The five sections (`src/components/home/`) + `src/app/page.tsx`

| File | What it renders |
|---|---|
| `Hero.tsx` | Full-bleed hero (`/images/hero-living.webp`, `fill` + `priority`, `sizes="100vw"`), `h1` `[HEADLINE HERE]` (`font-heading text-6xl md:text-8xl`), one "Explore the collection" link → `/collections` |
| `CategoryTiles.tsx` | 3 tiles (`tile-home/office/outdoor.webp` at their natural 900×491 ratio) → `/collections/home\|office\|outdoor`; labels resolved from `siteConfig.navLinks` by href so they can never drift from the nav |
| `FeaturedPieces.tsx` | 6 cards (4:5 `aspect-[4/5]` frames, hairline ivory card), `[PRODUCT NAME HERE]` / `[PRICE HERE]`, shadcn outline "Read more" (fills brand red on hover per DESIGN §5) |
| `BrandStatement.tsx` | `siteConfig.companyProfile` verbatim (DESIGN §1a — no added tagline) |
| `ContactStrip.tsx` | `siteConfig.contact` (address/phone/email/hours) in a `<dl>`, DESIGN §4 small uppercase labels |
| `fade-rise.tsx` | shared Framer Motion reveal: `initial {opacity:0,y:20}` → `whileInView {opacity:1,y:0}`, 0.5s, once |

`src/app/page.tsx` renders `<main>` → Hero → CategoryTiles → FeaturedPieces → BrandStatement → ContactStrip
(auditor H2 — create-next-app boilerplate — fully gone).

### Image→label mapping decision (Part-1 audit fix)

The Stitch export's category labels were shifted one slot against the images. Labels were mapped to what
each image actually shows (owner direction 2026-12-13), NOT copied from the export:
sofa / dining-table / bed → **"Home & Living"**; office-chair / conference-table → **"Office"**;
outdoor-chair → **"Outdoor"**. These strings are owner-directed and differ from the DESIGN §7 category
names — recorded as an owner decision (TASKS §7, frontend-auditor #2).

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 1 HIGH / 2 MEDIUM / 6 LOW.**

- **#1 (HIGH) FIXED** — taupe `text-muted-foreground` category label on the stone `bg-secondary` section
  = 4.46:1, below AA. Fix: the featured card is now an ivory panel (`border border-border bg-background`),
  so the label sits on ivory = 5.18:1; the hairline border moved from the image to the card (matches the
  owner card spec "thin border-border").
- **#3 (MEDIUM) FIXED** — reduced-motion hydration mismatch in `fade-rise.tsx`: `useReducedMotion()`
  initialises from `matchMedia` on the client's first render (verified in framer-motion v15
  `use-reduced-motion.mjs:36-37`), so a reduced-motion client rendered a fragment where SSR rendered a
  `motion.div`. Fix: `MotionConfig reducedMotion="user"` — identical markup on server and client.
  Behaviour note: reduced-motion users now get a plain 0.5s opacity fade with the y-rise disabled
  (framer-motion's built-in handling) instead of no animation at all — owner may veto.
- **#2 (MEDIUM) RECORDED** (owner) — the owner-directed category labels above vs DESIGN §7 naming.
- **#4–#9 (LOW) RECORDED** (frontend, TASKS §7): `<section>` without headings (CategoryTiles,
  BrandStatement), asset-dependent hero contrast (no scrim; DESIGN §6 forbids gradients), bare-noun alt
  texts (real product names land in Part 2b), `CategoryTiles` label lookup can yield `undefined` if
  `navLinks` hrefs change, mixed file naming (PascalCase owner-specified vs kebab-case `fade-rise.tsx`).

**security-risk-assessor (1 run): 0 in-scope findings.** All six checks pass: no secrets/keys/tokens in
the seven files, no server-side env in the client bundle (only `NEXT_PUBLIC_WHATSAPP_NUMBER` via
`siteConfig`, already recorded), no `dangerouslySetInnerHTML`/`javascript:` hrefs/URL concatenation, no
server-only imports from client code, all images local, no open redirects or PII. One **out-of-scope
observation** (owner + backend): a live-format Brevo API key sits in the untracked, gitignored
`.env.local` (verified never committed) — rotate it if it was ever shared; key material intentionally
not reproduced anywhere in the repo docs (AGENTS §8 Secrets).

### Verification (2026-12-14, after the fixes)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, compiled 1.9s, TypeScript 4.0s, 4/4 static pages, `BUILD_OK`)
- `pnpm dev` → `curl http://localhost:3000` → **HTTP 200** → server stopped (`SERVER_STOPPED`)

### Next steps — Phase 3 (backend logic)

From the recorded handoffs in `docs/TASKS.md` §6 (owner: backend agent):

1. **Product and category contract** — published products with images, category tree, filters/sort/
   pagination; actions `createProduct`, `updateProduct`, `deleteProduct` (soft), `setProductStatus`,
   `toggleFeatured`, `removeProductImage`, category CRUD + reorder. Until ready: typed mocks in
   `src/features/products/mocks.ts` / `src/features/categories/mocks.ts` with the same signatures —
   those mocks replace the placeholder arrays in `FeaturedPieces.tsx`/`CategoryTiles.tsx` with no UI
   changes.
2. **Enquiry submission and Brevo** — `submitEnquiry`, `updateEnquiryStatus` + Brevo admin notification
   and customer confirmation; unblocks Contact, Product Detail enquiry, Enquiry Confirmation and Admin
   Enquiries. Until ready: typed mock in `src/features/enquiries/mocks.ts` (confirmation must not claim
   an email was sent).
3. **Settings** — `updateSiteSettings` and public read of WhatsApp/phone/email/address/hours; replaces
   the `[X HERE]` placeholders in `src/config/site.ts` (Home contact strip, footer, Contact, Admin
   Settings).
4. Frontend follow-ups queued meanwhile: Part 2b wire "Read more" → `/products/[slug]` when product data
   exists, Collections screen (TASKS §2 #2), and the recorded LOW cleanups in TASKS §7.

---

## Part 2b + QA chain — Collections ("Furniture") screen (appended 2026-12-14)

Status: the Collections screen is built and QA'd; the QA fixes + docs are **staged, NOT committed**.
(At QA start the whole Collections set was staged-but-uncommitted in git despite being described as
committed — nothing was blocked either way.)

### The screen (`src/components/collections/` + `src/app/collections/page.tsx`)

Built from Stitch project `5487036220347946674`, screen `7e246978163c4f049fb39e93eddc6705`
("Furniture Catalogue"), rendered at `/collections` inside `<main>` in the owner-specified order:

| Component | What it renders |
|---|---|
| `CollectionsHero.tsx` | Text-only ivory band ("Catalogue" eyebrow, "Furniture" `font-heading text-5xl md:text-6xl`, export subtext). **No banner image exists on this screen** (13 hosted URLs = 12 products + the logo) — owner decision 2026-12-14 to build the band per the export |
| `CollectionsToolbar.tsx` | Category tabs (All / Home Furniture / Office Furniture / Outdoor & More; active = `text-primary`/`border-primary`), `[XX] pieces` count, "Sort:" + shadcn `Select` (Featured default; Price L-H / Price H-L / Newest) |
| `SubCategoryChips.tsx` | Pills: All items, Living room, Bedroom, Executive, Dining, Balcony (owner's exact list); active = `bg-foreground text-background` |
| `ProductGrid.tsx` | `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`; 12 cards (4:5 frames, hairline ivory panels, category label, `[PRODUCT NAME HERE]`, `[PRICE HERE]`, "Read more" outline button) |
| `LoadMoreButton.tsx` | Centred shadcn outline "Load more" (continues the grid's stone band) |

`page.tsx` adds per-page `metadata` from the export's own `<title>`/subtext. Supporting additions:
`src/components/ui/select.tsx` (shadcn "base-nova" primitive generated via `pnpm exec shadcn add
select`, no new dependencies) and `--popover`/`--popover-foreground` tokens in `globals.css`
(the primitive's `bg-popover` was undefined in our theme).

### The 12 WebP files (`public/images/`)

Downloaded via `curl -L` from the screen's hosted URLs into `public/.raw/`, converted with sharp to
WebP q82 at 900w (the `=w1920` CDN variant is the largest the Stitch CDN serves — 1408×768 — and the
plain URL serves only 512×279, so the size suffix matters). All 12 were NEW (zero URL overlap with
the 11 existing images; the 13th hosted URL is the logo, deliberately not downloaded — DESIGN §2).
`public/.raw/` and the temp scripts were deleted afterwards.

`furniture-product-01.webp` … `furniture-product-12.webp` (900×491, two at 900×502):

### Image→label mapping (from the export — NOT shifted this time)

| File | Shows | Category label | Offer |
|---|---|---|---|
| 01 | linen three-seater sofa | Home Furniture | ✓ (old price) |
| 02 | smoked-oak executive desk | Office Furniture | — |
| 03 | teak outdoor lounge chair | Outdoor & More | — |
| 04 | boucle accent armchair | Home Furniture | — |
| 05 | leather executive chair | Office Furniture | ✓ (old price) |
| 06 | travertine/walnut dining table | Home Furniture | — |
| 07 | rattan outdoor bistro set | Outdoor & More | ✓ (old price) |
| 08 | walnut conference table | Office Furniture | — |
| 09 | fluted travertine coffee table | Home Furniture | — |
| 10 | charcoal sun lounger | Outdoor & More | — |
| 11 | walnut/cane credenza | Home Furniture | — |
| 12 | steel/oak bookcase | Office Furniture | — |

Offer badges + `[OLD PRICE HERE]` on exactly the three cards the export marks on offer (DESIGN §5
refined "Offer" text label, never a red block). Alt text = the export's descriptive prose.

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 1 HIGH / 3 MEDIUM / 4 LOW.**

- **HIGH FIXED** — category tab tap targets ≈26px < 44px (WCAG 2.5.8): tabs are now `min-h-11 flex
  items-end pb-2` (underline stays tight under the label via `items-end`).
- **MEDIUM #2/#3 FIXED** (same pass, the owner's fix criteria name focus states) — tabs and chips had
  no `focus-visible` styling; both now use the tokenised shadcn ring (`focus-visible:ring-3
  ring-ring/50`).
- **LOW FIXED** — `page.tsx` doc comment cited `siteConfig.navLinks` for the "All Furniture" label
  (that label lives in `components/layout/`); comment corrected (AGENTS §2.6).
- **MEDIUM RECORDED** (§7) — Sort popup focus cursor nearly invisible (`SelectItem` focus = stone on
  ivory ≈1.16:1, `ui/select.tsx:119`); deferred theming of the generated primitive.
- **LOW RECORDED** (§7) — `aspect-[4/5]` bracket syntax nit; `aria-label="Sort"` excludes the selected
  value from the accessible name; unheaded `<section>` landmarks (same deferred bucket as Home #4/#5).
- **DEFERRED Phase 3 wiring (recorded in §7 under the owner's PLACEHOLDER GUARD):** "Read more" must
  become an anchor to `/products/[slug]` when data lands (also Home Part 2b); tabs/chips/labels must
  become data-driven with ONE category naming system; loading/empty/error states; re-check `sizes` if
  the grid spec changes; `aria-pressed` semantics if the controls become navigational.

**security-risk-assessor (1 run): 0 CRITICAL / 0 HIGH** (3 LOW completeness notes on accepted
placeholders, 2 INFO carry-forwards). All six checks negative: no secrets/keys anywhere in scope, the
only `process.env` reference in `src/` is `NEXT_PUBLIC_WHATSAPP_NUMBER` (intentionally public), no
`dangerouslySetInnerHTML`/`javascript:` URLs, no server-only imports in client code, all 12 images
local (`next.config.ts` has no `remotePatterns`), no PII/open redirects. Carry-forwards recorded in
§7: security headers in `next.config.ts` (AGENTS §13 "after approval") and `src/lib/env.ts` not yet
created (must keep `BREVO_API_KEY`/service-role server-only when it is).

### Verification (2026-12-14, after the QA fixes)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, `/collections` prerendered static, `BUILD_OK`)
- `pnpm dev` → `curl http://localhost:3000/collections` → **HTTP 200** → server stopped (`SERVER_STOPPED`)

### Next steps — Phase 3 (backend logic)

From docs/TASKS.md §6 (owner: backend agent) — same three contracts as the Home screen:

1. **Product and category contract** — published products with images, category tree, filters
   (category, sub-category, search, price, availability), sort (newest, price low/high), pagination;
   actions `createProduct`, `updateProduct`, `deleteProduct` (soft), `setProductStatus`,
   `toggleFeatured`, `removeProductImage`, category CRUD + reorder. Until ready: typed mocks in
   `src/features/products/mocks.ts` / `src/features/categories/mocks.ts` with the same signatures —
   they replace the static `pieces` array in `ProductGrid.tsx` and wire the tabs/chips/Sort/Load more
   (the §7 "Phase 3 wiring gaps" row lists exactly what must change).
2. **Enquiry submission and Brevo** — `submitEnquiry`, `updateEnquiryStatus` + Brevo notifications;
   unblocks Contact, Product Detail enquiry, Enquiry Confirmation, Admin Enquiries.
3. **Settings** — `updateSiteSettings` + public read of WhatsApp/phone/email/address/hours; replaces
   the `[X HERE]` placeholders in `src/config/site.ts`.
4. Hardening carry-forwards: security headers in `next.config.ts` (needs owner approval), and
   `src/lib/env.ts` as the single validated env reader (keep service-role/Brevo keys server-only).

---

## Part 2c + QA chain — About screen (appended 2026-12-14)

Status: the About screen was built from the Stitch export and QA'd; the QA fixes + docs are **staged,
NOT committed** (at QA start git showed the About set staged-but-uncommitted despite being described as
committed — same situation as the Collections QA session; nothing was blocked either way).

### The screen (`src/components/about/` + `src/app/about/page.tsx`)

Built from Stitch project `5487036220347946674`, screen `7a03ca09a73c4707b00e1a3c8e92be62` ("About",
2560×7110), rendered at `/about` inside `<main>` in the export's order, with per-page `metadata` from
the export's own `<title>`:

| Component | What it renders |
|---|---|
| `AboutHero.tsx` | Full-bleed dark banner (`bg-foreground` band + `about-banner.webp` at `opacity-75`, `fill`+`priority`+`sizes="100vw"`, `h-135` = 540px) with a **flat** `bg-foreground/60` overlay behind the text block (owner decision "flat overlay, no gradient" — DESIGN §6 forbids gradients; measured 7.83:1 ivory contrast on the real asset). Export-literal copy: "About us" eyebrow + two-line `h1` company name, no subtext |
| `BrandStory.tsx` | "Our story" label + heading in a narrow left column, two export paragraphs, stats row (`2012` / `3 Core Divisions` / `Direct`) |
| `Capabilities.tsx` | Stone band + 3 numbered pillar cards (01 Design / 02 Manufacturing / 03 Sales and delivery) — the export's own body copy; eyebrow uses `text-foreground` (taupe-on-stone = 4.46:1, recorded footer precedent) |
| `Craftsmanship.tsx` | 4:3 image (`about-craftsmanship.webp`) + `[IMAGE CAPTION HERE]` + copy + **"Explore Collections"** → real `<Link href="/collections">` (owner direction), shadcn outline → brand-red fill on hover, `min-h-11` |
| `ValuesOrShowroom.tsx` | Showroom copy + 4:3 gallery image (`about-showroom.webp`) + `[IMAGE CAPTION HERE]` + **"Plan Your Visit"** → `<Link href="/contact">` (route pending Phase 2 — recorded in TASKS §7, owner-accepted, NOT a defect) |
| `VisitOrEnquire.tsx` | "Showroom & concierge" contact strip; the 4 values come from `siteConfig.contact` (DESIGN §11 bracketed placeholders), mirroring the Home contact strip |

All six reuse the shared `FadeRise` wrapper (`MotionConfig reducedMotion="user"`). No backend, no
database, no forms, no user input.

### The 3 WebP files (`public/images/`)

Downloaded via `curl -L` from the screen's hosted URLs (`=w1920` CDN variant — the plain URL serves
only 512px) into `public/.raw/`, converted with sharp to WebP q82, then `public/.raw/` and the temp
scripts deleted:

| File | Size | Notes |
|---|---|---|
| `about-banner.webp` | 1408×768, 106KB | 1920w target; Stitch CDN caps at 1408w (same as Home hero) |
| `about-craftsmanship.webp` | 900×491, 57KB | 900w / q82 |
| `about-showroom.webp` | 900×491, 67KB | 900w / q82 |

All 3 were NEW (zero URL overlap with the 23 existing images; the screen's other 2 hosted URLs are the
logo, deliberately not downloaded — DESIGN §2, local `public/brand/` mark only).

### Owner decisions applied (pre-build Q&A, 2026-12-14)

1. **Hero: flat overlay, no gradient** — replaced the export's `from-charcoal/80 → charcoal/20` scrim
   with a flat `bg-foreground/60` (also closes the recorded "scrim needs owner decision" item).
2. **Hero copy: export-literal** — "About us" + two-line company-name `h1`; no subtext, no placeholder.
3. **Scope: build the full export** — all six sections (the export's showroom branch lives in the
   required `ValuesOrShowroom.tsx`; the values grid became `Capabilities.tsx`).
4. **CTAs** — "Explore Collections" = real `/collections` link; "Plan Your Visit" = `/contact` link,
   pending route recorded in TASKS §7 as owner-directed, not a defect.

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 2 HIGH / 1 MEDIUM / 2 LOW.**

- **HIGH ×2 FIXED (same root cause)** — `Craftsmanship.tsx:23` and `ValuesOrShowroom.tsx:49` used
  `<Image fill>` inside `aspect-[4/3]` divs **without `relative`**: measured live, both photos detached
  to document top (y=0) and painted over the hero, so the About hero displayed `about-showroom.webp`
  instead of `about-banner.webp`; Next.js logged `parent element with invalid "position"`. Fix: added
  `relative` to both containers (matches the correct `ProductGrid.tsx:110` pattern). Verified by
  `tsc`/`build` + own review — **no auditor re-deploy** per the QA protocol.
- **MEDIUM RECORDED** (frontend, TASKS §7) — `about/page.tsx` metadata has no `openGraph`; the same gap
  exists in `collections/page.tsx`, so it is fixed once as a convention in the SEO pass (TASKS §5).
- **LOW RECORDED** (TASKS §7) — dead anchor `id="contact-strip"` (repo-wide: only its own definition);
  `aspect-[4/3]` bracket syntax (same style nit as the Collections `aspect-[4/5]` row).
- **Auditor's passing checks (measured):** token resolution (`max-w-content` 1320px, `tracking-label`
  1.44px, `min-h-11` 44px, `h-135` 540px), contrast (6.6:1 primary-on-ivory, 5.2:1 taupe-on-ivory,
  7.83:1 hero), one `h1` + correct heading order, 360px no horizontal scroll, visible focus rings,
  `tsc`/`lint` exit 0.
- **Out-of-scope escalations recorded in TASKS §7:** (1) **Home `FeaturedPieces.tsx` has the SAME
  `fill`-without-`relative` defect** (all 6 images at y=0 — separate Home task); (2) no skip link
  (WCAG 2.4.1 — shared Navbar/root layout task); (3) `src/app/sitemap.ts` / `robots.ts` missing
  (SEO pass).

**security-risk-assessor (1 run): 0 CRITICAL / 0 HIGH / 0 MEDIUM** (3 LOW + 1 INFO, no code changes
required). All six checks negative: no secret/key patterns in the 7 files or in the built
`.next/static/` client bundle (scanned for `v1.*`, `xkeysib-*`, `0x4*`, `supabase.co` — 0 hits); the
import graph is closed (only `FadeRise`, `button.tsx`, `siteConfig`, `cn` — the single env read is the
intentionally-public `NEXT_PUBLIC_WHATSAPP_NUMBER`); zero `dangerouslySetInnerHTML`/`javascript:`/
`eval`/event handlers; all hrefs static internal literals (`/collections`, `/contact`) — no
concatenation, no open redirects; all 3 images local with no `remotePatterns` in `next.config.ts`
(optimizer SSRF surface rejected) and the WebPs verified valid `RIFF/WEBP/VP8` with no embedded
scripts/XMP; no forms/PII/storage/logging. The 3 LOWs are the already-tracked `/contact` pending link
and the intentional bracketed placeholders (owner PLACEHOLDER GUARD); the INFO notes `FadeRise` is the
only client module (framer-motion, hydration-safe). It also re-ran `pnpm build`/`lint`/`tsc` — all
exit 0.

### Verification (2026-12-14, after the QA fixes)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, `/about` prerendered static, `BUILD_OK`)
- `pnpm dev` → `curl http://localhost:3000/about` → **HTTP 200** → server stopped (`SERVER_STOPPED`)

### Next steps — Contact screen next

1. **Contact screen (TASKS §2 #5, next):** resolves the "Plan Your Visit" `/contact` link; showroom
   address/phone/email/hours/map placeholder + the enquiry form (needs the `submitEnquiry` contract —
   §6 NEEDS-BACKEND, until ready a typed mock in `src/features/enquiries/mocks.ts`).
2. Then Enquiry Confirmation (§2 #6), then Product Detail (§2 #3) per the screen order.
3. Frontend follow-ups queued: the `FeaturedPieces` `relative` fix (Home), skip link, `openGraph` +
   `sitemap.ts`/`robots.ts` SEO pass, and the recorded §7 cleanups.
4. Phase 3 backend contracts unchanged from Part 2b (products/categories, enquiry + Brevo, settings).

---

## Part 2d + QA chain — Contact screen (appended 2026-12-14)

Status: the Contact screen was built from the Stitch export and committed by the owner as `8a0d4d4`;
this QA session's docs are **staged, NOT committed**.

### The screen (`src/components/contact/` + `src/app/contact/page.tsx`)

Built from Stitch project `5487036220347946674`, screen `dd947c6e346f4112b7d618349a8172f2` ("Contact",
2560×3642), rendered at `/contact` inside `<main>` in the export's order (page-header band →
2-column section), with per-page `metadata` from the export's `<title>`:

| Component | What it renders |
|---|---|
| `ContactHero.tsx` | Warm-stone band (the export has NO hero image on this screen): breadcrumb Home / Contact, `h1` "Contact us", subtext "Visit our showroom, call us or send an enquiry." — taupe-on-stone copy uses `text-foreground` (4.46:1 recorded precedent) |
| `ContactInfo.tsx` | Hairline-divided details from `siteConfig.contact` ([ADDRESS/PHONE/EMAIL/HOURS HERE] as plain text until Phase 3 settings) with Lucide `MapPin`/`Phone`/`Mail`/`Clock` icons (1.5px, brand-red accents); full-width red "Chat on WhatsApp" CTA (same digit-strip + pre-filled message as `WhatsAppButton.tsx`); 4:3 map placeholder (`relative` container) = `contact-map.webp` + owner-neutral alt + `[MAP HERE]` + "Get directions" `href="#"` |
| `EnquiryForm.tsx` | **VISUAL ONLY** stone form card ("Send an enquiry" + one-business-day line) with all 7 export controls as standard HTML/shadcn inputs and ZERO validation logic (no required rules, no react-hook-form/zod): Full name, Phone (`+254 XXX XXX XXX` placeholder, owner), Email (optional), "I am interested in" select (5 export options), "Product of interest" **dropdown** (owner swap — one `[PRODUCT NAME HERE]` MOCK option until Phase 3), Message textarea, consent checkbox, full-width red "Send enquiry" — the button itself calls `e.preventDefault()` and shows the temporary `role="status"` alert "Enquiry system launching soon." (auto-hides after 5s). No `action`/`method`/`onSubmit` on the form |

Supporting additions: `src/components/ui/input.tsx` + `src/components/ui/textarea.tsx` (shadcn
base-nova primitives generated via `pnpm exec shadcn add input textarea`, no new dependencies —
staged with the task per owner approval so the snapshot compiles).

### The 1 WebP file (`public/images/`)

| File | Size | Notes |
|---|---|---|
| `contact-map.webp` | 900×491, 41KB | 900w / q82 (owner's map-image spec); source 1408×768 = `=w1920` CDN cap. The screen's only new image — its other 2 hosted URLs are the logo ×2 (skipped, DESIGN §2). Downloaded via `curl -L` into `public/.raw/`, converted with sharp, then `public/.raw/` and the temp scripts deleted |

### Owner decisions applied (pre-build Q&A + CRITICAL REMINDER, 2026-12-14)

1. **Form = FULL export controls** (7 incl. "I am interested in" select + consent checkbox) with
   "Product of interest" swapped to a **dropdown** (the export's text input).
2. **Visual-only form**: standard HTML/shadcn inputs, NO validation logic; the submit button itself
   does `e.preventDefault()` + temporary alert "Enquiry system launching soon." (no RHF/zod/resolvers
   installed, no API/Brevo wiring — Phase 3).
3. **Map alt = "Decorative map illustration of showroom location"** (neutral; the export's alt
   asserted Foshan, China, contradicting DESIGN §1a Mombasa) and the **phone placeholder
   `+254 XXX XXX XXX`** (no +86 hint).
4. **Staging**: the 2 generated ui primitives staged with the task (owner approval — they'd otherwise
   break the snapshot).

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 0 HIGH / 1 MEDIUM / 3 LOW — zero code fixes required.**

- **MEDIUM RECORDED** (§7) — the map image's **pixels** still depict Foshan, China ("CONTACT -
  Foshan HQ", "Foshan (China)", "Louvre Furniture Mall", company pinned in Foshan) plus native
  359×195 upscaling and Stitch export-widget chrome; the owner decision neutralised the alt only.
  Owner-accepted placeholder, deferred to the Phase 3 real map/directions replacement.
- **LOW RECORDED** (§7, folded into existing buckets): `aspect-[4/3]` bracket syntax; dead anchor
  `id="enquiry-form"` (plausible Phase-3 target for the product-page "Send an enquiry" link);
  contact details as nested `div`s instead of `<dl>/<dt>/<dd>` (pure semantics, no WCAG failure).
- **Out-of-scope notes recorded** (§7): stale "/contact does not exist yet" comment in
  `ValuesOrShowroom.tsx:12`; WhatsApp FAB transient edge-clip at some 360px scroll positions;
  `docs/design/` contains no export images so export comparison was impossible (visual QA ran
  against the built page); LCP `loading=eager` advisory (current lazy loading is correct per §7).
- **Auditor's passing checks (measured):** 360px `scrollWidth == clientWidth` with zero overflowing
  elements; all targets 44px; contrast 13.5:1 charcoal/stone, 5.18:1 taupe/ivory, 7.17:1
  white/red, 6.59:1 red/ivory (all AA); one `h1` + one `<main>`; labels/`aria-label`/`aria-current`
  correct; `role="status"` announced; map container `position: relative` (the About defect class
  verified absent); reduced-motion emulated → content visible, no animation; inert-form contract
  verified (submit shows the alert, no navigation); `tsc`/`eslint` exit 0; 0 console errors.

**security-risk-assessor (1 run): 0 CRITICAL / 0 HIGH / 0 MEDIUM** (2 LOW + 3 INFO, no code
changes required). All six checks negative: zero secret patterns in the 4 files and across **341
production build artifacts** (Brevo/Supabase/Turnstile patterns = 0 hits; the scanner's validity
proven by finding the intentionally-public `NEXT_PUBLIC_WHATSAPP_NUMBER`); the only `process.env`
in `src/` is that one public var; zero `dangerouslySetInnerHTML`/`javascript:`/URL concatenation
(the one built-HTML hit is Next.js's own error-page CSS, not markup); client import graph = react +
shadcn + lucide only (no Supabase/server modules); all images local (`remoteImages: []`), no
`remotePatterns`; zero open-redirect surface. **PII empirically proven inert**: realistic PII
submitted via click AND Enter → 0 fetch/XHR/beacon, 0 storage/cookie writes, 0 navigations, the
native submit event never fired; XSS payloads never reached `innerHTML`; the WhatsApp href
digit-strip (`replace(/[^0-9]/g,"")`) withstood 11 adversarial URL-injection inputs; no
`console.*` anywhere in `src/`. INFO records (§7): Phase 3 must forbid `action`/`method` on this
form until `submitEnquiry` is wired (PII-in-URL trap); `siteConfig.url` is a localhost dev
placeholder for future canonicals. The `.env.local` Brevo-key LOW is the already-recorded owner
item (§7 row for the Home QA).

### Verification (2026-12-14, after the QA — zero code changes were needed)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, `/contact` prerendered static, `BUILD_OK`)
- `pnpm dev` → `curl http://localhost:3000/contact` → **HTTP 200** → server stopped (`SERVER_STOPPED`)

### Next steps — Enquiry Confirmation screen next

1. **Enquiry Confirmation (TASKS §2 #6, next):** short thank-you, what happens next, contact link;
   no personal data in the URL; `noindex`. Depends on the `submitEnquiry` contract (§6 NEEDS-BACKEND,
   until ready a typed mock in `src/features/enquiries/mocks.ts`).
2. Then Product Detail (§2 #3) per the screen order.
3. Phase 3 wiring for Contact (§6): the EnquiryForm gains `submitEnquiry`/Brevo + the Phase 3 guard
   (no `action`/`method` until wired); "Product of interest" dropdown options become catalogue data;
   contact values become `tel:`/`mailto:`/maps links from settings.
4. Frontend follow-ups queued: stale About comment, bracket-syntax/unheaded-section/`<dl>` cleanup
   pass, skip link, `openGraph` + `sitemap.ts`/`robots.ts` + real `siteConfig.url` SEO pass.

---

## Part 2e + QA chain — Enquiry Confirmation screen + shared ProductCard (appended 2026-12-14)

Status: the screen and refactor were built in the previous task and committed by the owner as
`799a434`; this QA session's docs are **staged, NOT committed**.

### The screen (`src/components/enquiry/` + `src/app/enquiry-confirmation/page.tsx`)

Built from Stitch project `5487036220347946674`, screen `9a8068c85e124fe5a3f3a793b9da5d49`
("Enquiry Confirmation", 2560×3678), rendered at the owner-specified flat route
`/enquiry-confirmation` (AGENTS §5 sketch shows `enquiry/confirmation/` — recorded deviation),
inside `<main>` with per-page `metadata` (export `<title>` + `robots: { index: false }` per the
TASKS §2 #6 spec: no personal data in the URL, `noindex`):

| Component | What it renders |
|---|---|
| `ConfirmationContent.tsx` | Centred success mark (the export's bordered circle + check glyph = Lucide `Check` 1.5px — the screen has no icon image), export headline "Thank you, we have received your enquiry" (`font-heading`, h1), export subtext "Our team will get back to you shortly", and the export's two CTAs with REAL destinations (owner Q&A): "Continue browsing" outline → `/collections`, "Chat on WhatsApp" red → `wa.me` with the SAME digit-strip logic as `WhatsAppButton.tsx` (`siteConfig.contact.whatsapp` ← `NEXT_PUBLIC_WHATSAPP_NUMBER`, placeholder fallback) and the owner's pre-fill **"Hi, I just submitted an enquiry and would like to follow up."** (`encodeURIComponent`). Both `min-h-11` (44px) with the shadcn `focus-visible` ring. Static page — zero backend/form logic |
| `SuggestedPieces.tsx` | Headed export section "Suggested pieces" (`h2`) — a 3-card row using the SHARED `ProductCard` (owner: "no new card variant"), export alt texts + category labels (Home Furniture ×2, Office Furniture), `[PRODUCT NAME HERE]`/`[PRICE HERE]` placeholders, static `type="button"` "Read more" (Phase 3 link) |

### The 3 WebP files (`public/images/`)

| File | Size | Notes |
|---|---|---|
| `suggested-armchair.webp` | 900×491, 34KB | 900w / q82 (product-shot convention — the 400px/q90 icon spec doesn't apply: this screen has no icon/illustration images) |
| `suggested-coffee-table.webp` | 900×491, 56KB | source 1408×768 = `=w1920` CDN cap |
| `suggested-credenza.webp` | 900×491, 25KB | downloaded via `curl -L` into `public/.raw/`, converted with sharp, `.raw/` + temp scripts deleted |

### Shared ProductCard extraction (owner CRITICAL, same task)

- `src/components/shared/ProductCard.tsx` — the ONE card implementation (AGENTS §5 reserves
  `components/shared` for product-card): strict superset of the two previous inline cards. The
  Offer badge, `[OLD PRICE HERE]` struck-through span and `offer` flag from ProductGrid pass
  through untouched; `sizes` prop keeps each grid's original string (Home 640px breakpoint,
  Collections 768px); `titleAs` prop keeps the original heading levels (h3 Home/Suggested,
  h2 Collections) so every page's accessibility outline is unchanged.
- BOTH `src/components/home/FeaturedPieces.tsx` and `src/components/collections/ProductGrid.tsx`
  refactored to import it (inline cards removed; data arrays/types untouched). Home's price `<p>`
  was normalised to the Collections markup (inert `flex items-baseline gap-3` wrapper + inner
  `<span>` — pixel-identical, recorded in TASKS §7).
- Render-identity probed on the prerendered HTML: Collections keeps 3 Offer badges + 3 old prices
  + 12 `h2` names + 768px `sizes`; Home keeps 6 `h3` names + 640px `sizes` + 0 offer elements;
  the confirmation row renders 3 `h3` cards with no offers.

### Owner decisions applied (pre-build Q&A + CRITICAL blocks, 2026-12-14)

1. **CTAs = export labels with real destinations** ("Continue browsing" → `/collections`,
   "Chat on WhatsApp" → wa.me) — the export's dead `href="#"` replaced.
2. **Full export scope incl. "Suggested pieces"** (3 product photos at 900w/q82).
3. **WhatsApp pre-fill** = owner's exact copy (above), same digit-strip logic as
   `WhatsAppButton.tsx`; both buttons `min-h-11` + focus-visible rings.
4. **Shared ProductCard** extracted (superset; both call sites refactored; all three staged
   together); static placeholders only — no backend logic anywhere on this screen.

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 0 HIGH / 1 MEDIUM / 3 LOW — zero code fixes required.**

- **MEDIUM RECORDED** (§7): `aspect-[4/5]` bracket arbitrary-value syntax in `ProductCard.tsx:40`
  (AGENTS §6; Tailwind 4.3.3 supports `aspect-4/5`) — carried over byte-identical from both
  pre-existing cards (verbatim extraction), syntax-only, now the pattern's single implementation.
  Folded into the existing bracket-syntax cleanup bucket.
- **LOW RECORDED** (§7): empty `<div>` divider should be `<hr>` (`page.tsx:27`); number-less
  `wa.me/?text=` fallback when the env var is unset (logic byte-identical to
  `WhatsAppButton.tsx:12–13`, no hardcoded number — root cause is the shared config, already-
  recorded owner item); `SuggestedPieces` has no 2-column tablet step (export's 3-piece row —
  defensible, nothing breaks).
- **Refactor-preservation verdict: PASS (recorded §7)** — diffed against `799a434^`: offer badge
  and old-price classes byte-identical, `titleAs` h3/h2 correct per call site, each `sizes` string
  matches its original exactly, Home price visual classes identical, and `aspect-[4/5]`/
  `[PRODUCT NAME HERE]` occur ONLY in ProductCard (no leftover inline copies).
- **Out-of-scope note recorded** (§7): `src/config/site.ts:23` reads `process.env` directly
  instead of via `src/lib/env.ts` (AGENTS §7) — Phase 3 settings/env pass, coordinate (env.ts is
  backend-owned).
- **Auditor's passing checks:** focus-visible rings on BOTH CTAs (executed the real `cn` merges),
  contrasts 7.17:1 white/red, 4.9:1 white/red-hover, 5.18:1 taupe/ivory, 6.5:1 focus border —
  all AA; heading order h1→h2→h3; `min-h-11` = 44px verified; 360px clean; `motion-safe` zoom
  1.05/500ms + `MotionConfig reducedMotion="user"`; all 3 images `fill` in `relative aspect-[4/5]`
  with `sizes`; `tsc` + `eslint` exit 0.

**security-risk-assessor (1 run): 0 CRITICAL / 0 HIGH / 0 MEDIUM / 0 LOW — no code changes
required.** All six checks negative: WhatsApp href proven origin-locked (14/14 adversarial env
payloads — `javascript:`, `//evil`, `data:`, CRLF, traversal, empty — resolved to the
`https://wa.me` origin only; the digit-strip is a total filter, `encodeURIComponent` pre-fill,
`noopener noreferrer` present); zero hardcoded phone numbers (repo grep 0); zero secret patterns
(the only `process.env` in `src/` is the public `NEXT_PUBLIC_WHATSAPP_NUMBER`; import graph =
react/framer-motion/base-ui/cva/cn only); zero `dangerouslySetInnerHTML`/`innerHTML`/`eval`; the
page consumes ZERO URL/query/header data (no `useSearchParams`/`searchParams`/`headers()` anywhere
in `src/`); all 21 referenced image paths local `next/image` (0 remote, 0 missing); exactly 1
external URL literal in scope (the wa.me link); no PII storage/logging/fetch, no `console.*`;
`noindex` confirmed. INFO notes (intentional/already recorded): inert `Read more` `type="button"`,
the `[WHATSAPP HERE]` fallback, and the `.env.local` Brevo key (owner item).

### Verification (2026-12-14, after the QA — zero code changes were needed)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, 8/8 static incl. `/enquiry-confirmation`, `BUILD_OK`)
- `pnpm dev` → `curl http://localhost:3000/enquiry-confirmation` → **HTTP 200** → server stopped (`SERVER_STOPPED`)

### Next steps — Product Detail screen next

1. **Product Detail (TASKS §2 #3, next):** large gallery with thumbnails, name/category/price,
   "Enquire on WhatsApp" + "Send an enquiry" link (target the `id="enquiry-form"` anchor on
   `/contact`), descriptions, specification list, availability, "You may also like" row (now easy —
   the shared `ProductCard`).
2. Then the remaining frontlog: SEO pass (`openGraph`, `sitemap.ts`/`robots.ts`, real
   `siteConfig.url`), skip link, cleanup pass (bracket syntax incl. `ProductCard.tsx:40`,
   `<hr>` divider, stale About comment, `<dl>` contact semantics).
3. Phase 3 wiring: `submitEnquiry`/Brevo (with the recorded no-`action`/`method` guard), product
   links for every "Read more", catalogue-driven card data replacing the placeholders, settings-
   driven contact values, `site.ts` env read via `src/lib/env.ts`.

---

## Part 2f + QA chain — Product Detail screen (appended 2026-12-14)

Status: the screen + the owner-approved `layout.tsx` Suspense fix were committed by the owner; this
QA session's one code fix (gallery ARIA) + docs are **staged, NOT committed**.

### The screen (`src/components/product/` + `src/app/products/[slug]/page.tsx`)

Built from Stitch project `5487036220347946674`, screen `f2f1022b58004413b1ab39a68cff7c50`
("Product Detail", 2560×6104), the last public screen (TASKS §2 #3), inside `<main>` with Navbar/
Footer/WhatsApp button from the root layout (DESIGN §5a):

| Component | What it renders |
|---|---|
| `ProductGallery.tsx` (client) | 4:3 main image (`relative` + `next/image` fill, priority, hero = index 0), circular prev/next arrows (40px circle inside a 44px hit area, `tabindex=0`, aria-labelled, modulo-6 wraparound over all 6 images), 5-thumb strip `grid-cols-3` mobile / `lg:grid-cols-5` (active = `border-primary` 2px, inactive = `opacity-60 hover:opacity-100`), touch swipe (DESIGN §10), no zoom; all 6 export `data-alt` texts verbatim on the cycling main image |
| `ProductInfo.tsx` | Export breadcrumb `Home / [CATEGORY HERE] / [SUB-CATEGORY HERE]`; 7/5 split with `lg:sticky lg:top-28` summary: category label, `h1`, price + struck old price, availability dot, **CTA pair** — "Enquire on WhatsApp" (wa.me digit-strip byte-identical to `WhatsAppButton.tsx`, pre-fill verbatim "Hi, I'm interested in [PRODUCT NAME HERE] and would like more details.") + "Send an enquiry" → `/contact#enquiry-form` (anchor exists at `EnquiryForm.tsx:59` — the earlier dead-anchor record is RESOLVED), both `min-h-11` + focus rings; delivery box (Lucide `Truck`) |
| `ProductDetails.tsx` | Warm-stone band (`bg-secondary`) — "Craftsmanship & Details" `<section>`/`<h2>`/`<p>` (export's two description paragraphs), 5-row Specifications as `<dl>/<dt>/<dd>` with hairline dividers (`[VALUE HERE]`), 2 lifestyle photos in a 4:3 `md:grid-cols-2` row with export alts. **No tabs, no "Care Instructions"** — owner Q&A renamed the template's `ProductTabs.tsx` |
| `RelatedProducts.tsx` | "You may also like" `<h2>` + 4 cards on the SHARED `ProductCard` (`titleAs="h3"`, category "Home Furniture", export alts) + "View all" → `/collections` |

`page.tsx` adds the export `<title>` "FOSHAN — Product Detail" + the export's first description
paragraph as the meta description, `generateStaticParams` (owner verify slug `sofa-test`) and
`instant = false` (see the build-blocker record below). The `[slug]` param is deliberately
unconsumed — Phase 3 validates it via the backend `schemas.ts` contract; product JSON-LD is
deferred to the SEO pass.

### The 12 WebP files (`public/images/`)

Downloaded via `curl -L` from the export's hosted URLs into `public/.raw/`, converted with sharp,
then `public/.raw/` + the convert script deleted:

| Files | Spec |
|---|---|
| `product-sofa-hero.webp` | 768×1376 native (the source is PORTRAIT; the 1920w target is N/A — the export itself crops it `object-cover` in the 4:3 frame), q82, 74KB |
| `product-sofa-thumb-01..05.webp` | 400w / q90, 10–19KB (the owner's thumb spec) |
| `product-lifestyle-01/02.webp` | 900w / q82 (established section convention) |
| `product-related-01..04.webp` | 900w / q82 (established card convention) |

### Build blocker + owner-approved fix (the repo's first dynamic route)

`next build` failed exporting the `/products/[slug]` fallback shell: the shared Navbar's
`usePathname()` cannot be frozen for an unknown path under Next 16 `cacheComponents`
(`blocking-prerender-client-hook`). ALL in-page escapes were rejected/ineffective — `dynamic` and
`dynamicParams` are hard errors under cacheComponents, `instant = false` does not skip prerendering,
and `generateStaticParams` alone still exports the failing shell. Fixed with the documented [stream]
remedy **with the owner's explicit approval (mid-task Q&A + CRITICAL block)**: wrap ONLY
`<Navbar />` in `<Suspense>` in `src/app/layout.tsx` with a CLS-safe empty
`h-16 border-b border-border bg-background md:h-20` fallback box (Footer/WhatsAppButton and
`Navbar.tsx` untouched). Note: the CRITICAL snippet's `h-[80px] lg:h-[64px]` was corrected to
`h-16 md:h-20` per the same block's "exact same height as real navbar (h-20 desktop / h-16 mobile)"
+ AGENTS §6 (no arbitrary values). Result: `/products/sofa-test` ○ static, `/products/[slug]`
◐ partial prerender; every slug renders the placeholder (dev-verified 200). Phase 3 swaps
`generateStaticParams` to catalogue slugs; the docs-preferred long-term fix (push `usePathname`
into Suspense-wrapped Navbar leaves) stays queued for the dedicated header task with the
6-breakpoint header QA.

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 1 HIGH / 5 MEDIUM / 4 LOW.**

- **HIGH FIXED** — `ProductGallery.tsx` had a half-implemented tabs pattern: the strip renders
  indices 1–5, so with the hero active NO tab had `aria-selected="true"` (invalid state); no roving
  tabindex/Arrow-key handling; `tabpanel` never `aria-labelledby` its tab. Fix: dropped the tab
  roles entirely — strip is now `role="group"` + `aria-pressed` toggles (honest for a carousel whose
  hero has no tab), main container a plain div (dead `id`/`aria-controls`/`aria-label` removed).
  Verified by `tsc`/`build` + own review — **no auditor re-deploy** per the owner's QA protocol.
- **MEDIUM RECORDED** (§7): `aspect-[4/3]` bracket syntax in `ProductGallery`/`ProductDetails`
  (fold into the project-wide bracket bucket); breadcrumb links ≈16px hit area < 44px law;
  `/contact#enquiry-form` scrolls under the 65/81px sticky header (no `scroll-mt-*` /
  `scroll-padding-top` — target file not in this task's stage list).
- **MEDIUM FIXED (owner-directed immediately after the QA report):** the `layout.tsx` Suspense
  fallback was **1px shorter** than the real navbar (real = `h-16 md:h-20` div + `border-b` on the
  header = 65/81px; fallback = `border-b` inside the border-box = 64/80px) → 1px CLS when the
  navbar streams in. Fix applied in `src/app/layout.tsx`: nest
  `<div className="border-b border-border bg-background"><div className="h-16 md:h-20" /></div>` —
  the owner's Step-5 stage-list limit was explicitly superseded by this instruction; verified
  `tsc`/`build` → 10/10 and amended into the audit commit. (The owner's `sed` pattern listed the
  classes in a different order and would have silently no-op'd; the identical result was applied
  via exact-match edit.)
- **LOW RECORDED** (§7): thumbnail `alt=""` (WCAG-correct for redundant thumbs — owner confirms);
  `focus-visible:ring-ring/50` ≈2.4:1 vs `WhatsAppButton`'s full-opacity ring (consistency pass);
  inert "Read more" buttons (Phase 3 link, known placeholder pattern).
- **Auditor's passing checks (mandates):** every `fill` has a `relative` parent (the About defect
  class absent); `<section>`/`<h2>`/`<p>` + `<dl>/<dt>/<dd>` hairline specs correct; WhatsApp
  expression byte-for-byte identical to `WhatsAppButton.tsx:12–13` and `/contact#enquiry-form`
  resolves (`EnquiryForm.tsx:59`); both CTAs `min-h-11` + focus rings; 6 images, hero = 0,
  wraparound `(current + delta + len) % len`, 44px arrows wrapping 40px circles, 3/5-col strip,
  2px active border, no zoom; tokens/headings (h1→h2→h3, one `<main>`)/contrast AA/reduced-motion
  pass; Suspense wraps ONLY the Navbar; `instant`/`generateStaticParams` verified against the
  Next 16.5.1 source as coherent and correctly commented.

**security-risk-assessor (1 run): 0 CRITICAL / 0 HIGH / 0 MEDIUM / 1 LOW / 5 INFO — all 6
owner-mandated checks PASS, zero code changes.** (1) `[slug]` never reaches render (page takes no
props; 0 `params`/`searchParams`/`headers` reads; 0 `dangerouslySetInnerHTML`/`eval`); (2) WhatsApp
origin-locked — 14/14 adversarial payloads resolved to `https://wa.me` only, digit-strip +
`encodeURIComponent` byte-identical to the reference, `noopener noreferrer` present, 0 hardcoded
numbers in `src/`; (3) no PII — gallery state is a bounds-safe numeric index + touch ref, 0
storage/cookie/fetch/console; (4) 0 secret patterns in `src/` and the whole `.next` tree, single
`process.env` = the public `NEXT_PUBLIC_WHATSAPP_NUMBER`, client/server split correct; (5) all
images local, exactly 1 external URL literal (wa.me); (6) the committed `layout.tsx` Suspense diff
is import + wrapper + static div only — no security impact. **LOW (owner):** the dummy
`.env.local` number `1234567890` is inlined into gitignored `.next/` artifacts (0 source hits;
public business contact) — set the real E.164 in the deploy env (already-recorded row). **INFO
recorded (§7):** `NEXT_PUBLIC_WHATSAPP_NUMBER` is missing from `.env.example` (shared file — not
edited); `instant = false` has no security impact (byte-identical output for any slug); no
`noindex` needed for placeholders (Phase 3 adds per-product metadata + JSON-LD); no security
headers in `next.config.ts` (existing AGENTS §13 row).

### Verification (2026-12-14, after the QA fix)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm lint` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, 10/10 pages: `/products/sofa-test` ○ static,
  `/products/[slug]` ◐ partial prerender)
- `pnpm dev` → `curl http://localhost:3000/products/sofa-test` → **HTTP 200** (bonus probe:
  `/products/another-piece` → 200) → server stopped (`SERVER_STOPPED`)

### Next steps — Phase 3 (backend logic)

1. **Product and category contract** (§6 NEEDS-BACKEND): the `[slug]` lookup, per-product metadata
   + JSON-LD (SEO pass), `generateStaticParams` from catalogue slugs, spec/price/availability data
   replacing `[X HERE]`, "You may also like" from real related products, and the `Read more`
   anchors on Home/Collections finally pointing at real slugs. Until ready: typed mocks in
   `src/features/products/mocks.ts` with the same signatures.
2. **Enquiry submission and Brevo** (§6): "Send an enquiry" already targets
   `/contact#enquiry-form` — the Contact form gains `submitEnquiry` with the recorded no-
   `action`/`method` guard; the product WhatsApp pre-fill becomes the real product name + link.
3. **Settings** (§6): WhatsApp/phone/email/address/hours replace the `[X HERE]` placeholders
   (incl. `siteConfig.contact.whatsapp` → real E.164, which also silences the LOW env finding).
4. Frontend follow-ups queued: the `layout.tsx` fallback 1px CLS (owner approval needed), breadcrumb
   44px + `scroll-mt` anchor fixes, focus-ring consistency, bracket-syntax cleanup, skip link,
   and the SEO pass (`openGraph`, `sitemap.ts`/`robots.ts`, real `siteConfig.url`, metadata title
   pattern, JSON-LD).

## Part 2g + QA chain — Terms and Conditions screen + Footer link (appended 2026-12-15)

### The screen (`src/components/legal/TermsContent.tsx` + `src/app/terms/page.tsx`)

Static placeholder screen from Stitch export `b89a774dab834c00974374bda4a7fee8` (project
`5487036220347946674`, "Terms and Conditions", 2560×5532) — no backend, no forms, no data.

- **Page-header band:** "Legal" eyebrow → single `<h1>` "Terms and Conditions" →
  `Last updated: [EFFECTIVE DATE HERE]` (owner's date-placeholder rule overrides the export's
  `[DATE HERE]`).
- **Two-column editorial body:** sticky left TOC (`<aside>` + `<nav aria-label="Table of
  Contents">`, 7 anchor links, clause 1 = export's active state) + right column of 7 numbered
  clauses — now wrapped in **`<article>`** (auditor HIGH-1 fix), each clause a `<section>` with
  `<h2>` + the export's verbatim placeholder body `[TERMS AND CONDITIONS CONTENT HERE]`, hairline
  dividers, `scroll-mt-24` under the 64/81px sticky header.
- `FadeRise` (reduced-motion safe), tokens only, `max-w-content` + `leading-relaxed`.
- `page.tsx` metadata title = owner's exact string `"Terms and Conditions | Foshan Furniture"`;
  description derived from the export's own clause headings (201 chars → trim in SEO pass).
- **No images on this screen** — its only hosted URLs were the shared FOSHAN logo (skipped per
  DESIGN §2 precedent); WebP conversion skipped, `public/.raw/` never created.
- **Export's inline TOC scroll-spy script deliberately NOT ported** (static initial state on
  clause 1) — owner to request if wanted.

### Footer link

The dead `<a href="#terms">Terms</a>` became `<Link href="/terms">Terms and Conditions</Link>` —
same hover classes as its siblings plus `inline-flex min-h-11 items-center` + full-opacity
`focus-visible:ring-ring` (avoids the recorded `/50` contrast LOW). Live-measured at
localhost:3000: **145×44px**, charcoal/stone 13.7:1, hover brand-red/stone 5.72:1 — both AA.
`Privacy` stays a `#privacy` anchor until its page ships.

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run) — 0 CRITICAL / 2 HIGH / 2 MEDIUM / 4 LOW:**

| # | Sev | Finding | Action |
|---|---|---|---|
| 1 | HIGH | No `<article>` in TermsContent (build spec wants `<article>` + `<section>`) | **FIXED:** clause document body column wrapped in `<article>`; bands/clauses stay `<section>` |
| 2 | MEDIUM | TOC active state colour-only, no `aria-current` (owner suggested `"page"`) | **FIXED:** `aria-current="location"` on the static clause-1 link — auditor ruled `"page"` ARIA-**incorrect** for same-page fragments; scroll-spy port must use `location` too |
| 3 | MEDIUM | TOC links lack the repo-standard focus ring (UA default passed 2.4.7 but diverged) | **FIXED:** added `focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none` |
| 4 | HIGH | Footer `#privacy` is a dead fragment (no route, no target) — pre-existing | **DEFERRED (owner):** real fix = build the Privacy screen (the explicit "next" task); pairs with finding 6 |
| 5 | LOW | Band h1 `text-3xl md:text-4xl` ≠ ContactHero's `text-5xl md:text-6xl` | Verified export-driven (ivory band vs stone band) — intentional, no change |
| 6 | LOW | Privacy anchor lacks 44px/focus treatment | Deferred with #4 (fix together when `/privacy` ships) |
| 7 | LOW | Meta description 201 chars (>160) | Deferred to SEO pass |
| 8 | LOW | Sticky TOC sits inside FadeRise's transform | Scroll-tested during dev check — sticky works post-reveal |

Passed explicitly: one `<h1>` → 7×`<h2>` (no skips), one `<main>`, `scroll-mt-24` vs 64/81px
header, TOC `min-h-11`, footer `Link`/`href`/44px/ring + contrast math, tokens-only, no
horizontal scroll at 360px, `MotionConfig reducedMotion="user"`, server component + static
metadata, placeholders untouched, legal row/social integrity.

**security-risk-assessor (1 run) — 0 CRITICAL / 0 HIGH / 0 MEDIUM / 3 LOW — passed, ship as-is:**

- **No secrets/PII/env values** in the three files (repo-wide grep `sk_`/`eyJ`/`SERVICE_ROLE`/…
  → 0 matches; no `process.env` in scope; no tracked `.env`; git history clean).
- **Zero `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function` repo-wide** — clause bodies
  are static JSX text nodes; no markdown/HTML pipeline exists to bypass.
- Only interpolated `href` is `#${clause.id}` fed by the hard-coded `as const` array — not
  exploitable. **Watch item:** if clause ids ever become CMS-sourced, sanitise `^[a-z0-9-]+$`.
- `/terms` Link = literal internal path (no open-redirect); no `target="_blank"` here (Footer's
  two externals both carry `rel="noopener noreferrer"`); static `metadata` export (no params);
  no Supabase/cookies/localStorage/fetch/server-actions; no new dependency → no supply-chain
  surface; static prerender with no session/PII state.
- LOWs all non-security and already tracked: dead `#privacy` (= auditor HIGH-4), TOC fragment
  hrefs (watch item above), 201-char description (= auditor LOW-7).

### Verification (2026-12-15, after the QA fixes)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm lint` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, 11/11 pages, `/terms` ○ static)
- `pnpm dev` → `curl http://localhost:3000/terms` → **HTTP 200** → server stopped
  (`SERVER_STOPPED`, port swept); Playwright confirmed the footer link (145×44px, `href=/terms`)
  and the band/TOC/clauses layout

### Next steps — Privacy Policy next?

1. **Privacy Policy screen** (`/privacy`) — resolves the dead `#privacy` anchor (auditor HIGH-4)
   and lets both legal-row links get the identical 44px/focus treatment (LOW-6). Needs a Stitch
   export or owner copy; same static-placeholder pattern as `/terms`.
2. **Owner content for `/terms`:** clause legal copy replacing `[TERMS AND CONDITIONS CONTENT HERE]`
   and the real `[EFFECTIVE DATE HERE]` value.
3. **Scroll-spy decision:** port the export's TOC scroll-spy (using `aria-current="location"`,
   MEDIUM-2) or keep the static initial state.
4. **SEO pass:** trim the 201-char description (LOW-7), add `openGraph`/canonical, align the
   metadata title pattern with sibling screens.

## Part 2h + QA chain — Privacy Policy screen + Footer link (appended 2026-12-15)

Status: the Privacy screen + Footer wiring were committed by the owner as `9bd0367` ("complete
Phase 2 public screens"); this QA session's docs are **staged, NOT committed**. Zero code fixes
were needed — both sub-agents ran once with no CRITICAL/HIGH.

### The screen (`src/components/legal/PrivacyContent.tsx` + `src/app/privacy/page.tsx`)

Static placeholder screen from Stitch export `68acc639f59a46cb9595e851592a8bbf` (project
`5487036220347946674`, "Privacy Policy", 2560×5340) — no backend, no forms, no data. Pattern
mirrors `TermsContent.tsx` (owner: "matching TermsContent.tsx pattern exactly") with this
export's own differences:

- **Page-header band:** "Legal" eyebrow → single `<h1>` "Privacy Policy" →
  `Last updated: [EFFECTIVE DATE HERE]` (owner's date-placeholder rule; export said `[DATE HERE]`).
- **Two-column editorial body:** sticky left TOC (`<aside>` + `<nav aria-label="Table of
  Contents">`, 6 anchor links, **no active state** — the export ships no scroll-spy script, so no
  clause-1 highlight and no `aria-current`; links charcoal → hover brand-red) + right column
  wrapped in **`<article>`**: intro `<p>` before clause 1, then 6 numbered `<section>`/`<h2>`
  clauses with hairline dividers (every clause `border-t` — the intro precedes clause 1, unlike
  Terms), `scroll-mt-24`, `min-h-11` + focus rings on TOC links.
- **Clause 6 ends in the export's warm-stone "Showroom Privacy Contact" box**
  (`[EMAIL HERE]`/`[PHONE HERE]`/`[ADDRESS HERE]`); taupe-on-stone labels → `text-foreground`
  (recorded 4.46:1 AA precedent).
- Spacing is **export-literal** (`space-y-12`/`pt-10`/`mb-4` — differs from Terms'
  `space-y-14`/`pt-12`/`mb-5` by design; verified against the export HTML at QA).
- `FadeRise` (reduced-motion safe), tokens only, `max-w-content` + `leading-relaxed`.
- `page.tsx` metadata title = owner's exact string `"Privacy Policy | Foshan Furniture"`;
  145-char description from the export's clause headings (≤160).
- **No images on this screen** — its only hosted URL is the shared FOSHAN logo (DESIGN §2
  skip); WebP conversion skipped, `public/.raw/` never created.

### Footer link

The dead `<a href="#privacy">Privacy</a>` became `<Link href="/privacy">Privacy Policy</Link>` —
**byte-identical class string** to the Terms link (`inline-flex min-h-11 items-center
transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring
focus-visible:outline-none`). Live-measured at localhost:3000: **93×44px**, charcoal/stone
**13.58:1**, hover brand-red/stone **5.67:1** — both AA. Both legal-row links are now live; the
Terms-QA HIGH-4/LOW-6 carry-forwards are resolved.

### QA chain — each sub-agent ran EXACTLY ONCE (no re-deploys, no fix-and-check loops)

**frontend-auditor (1 run): 0 CRITICAL / 0 HIGH / 0 MEDIUM / 2 LOW — zero code fixes required.**

- **LOW-1 RECORDED** (§7, optional semantics pass): contact box renders Email/Phone/Address as
  `<div><span>` — `<dl>/<dt>/<dd>` would be semantically correct; no a11y failure, no visual
  impact; folds into the recorded Contact `<dl>` bucket.
- **LOW-2 CLOSED as export-literal** (§7): spacing deltas vs TermsContent checked against the
  export HTML — the export ships `space-y-12`/`pt-10`/`mb-4`; export-driven, not drift.
- **Notes (not findings):** scroll-spy absent = export-faithful (no aria-current, no highlight,
  no half-implemented state) — owner-gated deferred, applies to BOTH legal pages; bracket-syntax
  bucket absent from all three files.
- **Passed explicitly:** `<article>` wraps the body with intro before clause 1; h1→6×h2 no
  skips, one h1, one `<main>`; TOC aria-label + 6 exact id matches + 44px + focus rings +
  `scroll-mt-24` ≥ 64/81px header; both footer Links byte-identical, 13.58:1/5.67:1, zero dead
  anchors; contact box zero `text-taupe`, 13.58:1, placeholders intact, inside clause 6;
  tokens-only; metadata title exact + 145 chars; server component; Footer chrome undisturbed.

**security-risk-assessor (1 run): 0 CRITICAL / 0 HIGH / 0 MEDIUM / 2 LOW / 2 INFO — passed,
ship as-is.**

- **No secrets/PII/env** in the three files (grep hits = design-token prose false positives; no
  `process.env` in scope).
- **Zero `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function` repo-wide** — clause bodies,
  intro and contact-box placeholders are all escaped JSX text nodes.
- Only interpolated `href` is `#${clause.id}` fed by the hard-coded `as const` array — no
  props/params/URL/DB path → not exploitable.
- `/privacy` + `/terms` = internal literal paths to routes that exist (no open-redirect); dead
  `#privacy`/`#terms` fragments confirmed gone repo-wide; socials carry `rel` + `aria-label`;
  metadata static; fully presentational (no Supabase/cookies/storage/server-actions/fetch —
  `@supabase/*` in package.json unreachable from this chain); no new dependency; A01–A10 pass
  or N/A; no logging → no PII-in-logs.
- **LOW-1 (owner):** social `href={siteConfig.socials.*}` scheme unvalidated — when placeholders
  become real URLs, enforce `https://` at the config boundary (Zod, AGENTS §7).
- **LOW-2 (frontend, comment-only):** annotate `PrivacyContent.tsx:25` — `clauses` must stay
  hard-coded (allowlist `^[a-z0-9-]+$` if ever data-driven); next touch of the file.
- **INFO:** keep real legal copy plain-text (never `dangerouslySetInnerHTML`); no security
  headers in `next.config.ts` = existing AGENTS §13 owner-gated row.

### Verification (2026-12-15, after the QA — zero code changes were needed)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm lint` → exit 0
- `pnpm build` → pass (Next.js 16.5.1 Turbopack, 12/12 pages, `/privacy` ○ static)
- `pnpm dev` → `curl http://localhost:3000/privacy` → **HTTP 200** → server stopped
  (`SERVER_STOPPED`); Playwright confirmed the footer row ("© … | Privacy Policy | Terms and
  Conditions", 93×44px) and the band/TOC/clauses/contact-box layout

### Next steps — Phase 3 Backend Logic

From docs/TASKS.md §6 (owner: backend agent) — the three Phase 2 contracts now unblock the full
admin panel and wire every placeholder screen:

1. **Product and category contract** — published products with images, category tree, filters
   (category, sub-category, search, price, availability), sort, pagination; actions
   `createProduct`, `updateProduct`, `deleteProduct` (soft), `setProductStatus`, `toggleFeatured`,
   `removeProductImage`, category CRUD + reorder. Until ready: typed mocks in
   `src/features/products/mocks.ts` / `src/features/categories/mocks.ts`. Replaces every
   `[PRODUCT NAME HERE]`/`[PRICE HERE]` and wires "Read more" → `/products/[slug]`.
2. **Enquiry submission and Brevo** — `submitEnquiry`, `updateEnquiryStatus` + Brevo admin
   notification and customer confirmation (persist first, then send in defensive try/catch);
   unblocks the Contact form (with the recorded no-`action`/`method` guard until wired), the
   product WhatsApp/enquiry CTAs and Admin Enquiries.
3. **Settings** — `updateSiteSettings` + public read; replaces the `[X HERE]` placeholders in
   `src/config/site.ts` (contact strip, footer, Contact, Admin Settings) — including the social
   URLs (security LOW-1) and `NEXT_PUBLIC_WHATSAPP_NUMBER`.
4. **Admin panel** (DESIGN §9, Phase 2 of the screen order): Login, Dashboard, Products,
   Add/Edit, Categories, Enquiries, Settings — plus auth (`requireStaff`), RLS and storage.
5. Frontend follow-ups queued meanwhile: SEO pass (`openGraph`, `sitemap.ts`/`robots.ts`, real
   `siteConfig.url`, description trims), scroll-spy decision for both legal pages, contact-box
   `<dl>` semantics, `clauses` hard-coding comment, skip link, bracket-syntax cleanup.

---

## Phase 3.4 — Public screens wired to backend (2026-12-15)

### Task
Owner Step 1–4: wire every public screen to the live Server Actions, replace settings-mapped
placeholders, Playwright-verify each route (screenshots → docs/test-reports/), write
docs/PHASE3.4-PUBLIC-WIRING-REPORT.md, stage only the listed paths. NO admin files, no backend
files, no invented data.

### Wiring done (8 files)
- WhatsAppButton (async): reads getSiteSettings() itself (Footer pattern); precedence prop →
  settings.whatsapp → siteConfig; every candidate must contain a digit so the seed
  [WHATSAPP HERE] falls through to NEXT_PUBLIC_WHATSAPP_NUMBER — resolves the §6
  NEEDS-FRONTEND handoff without touching layout.tsx.
- ProductGallery: new images prop (undefined = Phase-2 static set, array = product_images;
  arrows/thumbnails only when >1). products/[slug]/page.tsx builds it from product.images →
  imageUrl → undefined (normalised with normalizePublicImagePath).
- CollectionsToolbar: category tabs from a categories prop as real links with aria-current;
  live piece count with correct pluralisation; undefined props keep static tabs + [XX].
  collections/page.tsx fetches getCategories() + count and passes them.
- SuggestedPieces (async): getProducts({limit:3}) → shared ProductCards with real
  name/price/Read more; [] → empty state; empty image → neutral "No image" panel.
- PrivacyContent (async): contact box reads getSiteSettings() with siteConfig fallback.
- collections/[category]/page.tsx: category heading h1 → h2 (page had TWO h1s — hero
  "Furniture" + category name; one-h1 rule AGENTS §7; class-driven, pixel-identical).

### Verification (real output)
- Playwright MCP, dev server :3000, 10 screenshots in docs/test-reports/:
  01-home, 02-collections, 03-product-detail, 04-contact, 05-footer,
  06-enquiry-confirmation, 07-privacy, 08-contact-product-dropdown (lists all 6 seed
  products), 09-home-mobile-390 (no h-scroll, WhatsApp 56px), 10-collections-home-category.
- Single-h1 audit clean on every public route; 0 console errors except two pre-existing
  /contact notes (intermittent caret-color hydration warning — string absent from served
  HTML, .next bundles and all installed packages, Contact files untouched since 3.2, no
  recurrence; LCP warning for contact-map.webp).
- pnpm exec tsc --noEmit → 0; pnpm lint → 0; pnpm build → 24/24 pages;
  pnpm test → not run (no test script exists).

### CRITICAL backend defect found (handed off, NOT fixed — frontend lane)
products has two FKs to categories (category_id + sub_category_id), so the PostgREST embed
select("*, categories(name)") in src/features/products/queries.ts (lines 114/185/232) is
ambiguous → PGRST201 → every product read returns []/null. Evidence: DB has 6 published
products (4 featured) yet Collections shows 0 pieces and /products/sofa 404s; direct anon
query with the same select returns PGRST201; RLS fine (getProductNames without the embed
works — Contact dropdown lists all 6). Fix: categories!products_category_id_fkey(name) ×3 +
clear .next/cache/fetch-cache if stale. Filed as NEEDS-BACKEND in docs/TASKS.md §6.

### Placeholders
38 bracket matches audited — zero settings-mapped ones remain hard-coded. Remaining = owner
copy with no backend field (headline, image captions, map, delivery info, legal copy/dates,
social URLs), intentional no-backend fallback constants, site.ts fallbacks and comments.
Seed site_settings values ARE the DESIGN §11 placeholders, so wired screens display them
until the owner supplies real business details (honest, not invented).

### Staged (no commit, no push)
modified: src/app/collections/[category]/page.tsx, src/app/collections/page.tsx,
src/app/products/[slug]/page.tsx, src/components/collections/CollectionsToolbar.tsx,
src/components/enquiry/SuggestedPieces.tsx, src/components/layout/WhatsAppButton.tsx,
src/components/legal/PrivacyContent.tsx, src/components/product/ProductGallery.tsx;
new: docs/test-reports/phase3.4-*.png (10), docs/PHASE3.4-PUBLIC-WIRING-REPORT.md.
NOT staged: .opencode/prompts/backend.md (pre-existing), docs/TASKS.md + this file
(outside the owner stage list). NO admin files touched.

### QA chain addendum (2026-12-15, same session)
- security-risk-assessor: 0 CRITICAL/HIGH/MEDIUM; 3 LOW all pre-existing/owner-gated
  (next.config.ts security headers backlog, images.remotePatterns, escaped admin-name in
  WhatsApp prefill) + 2 INFO. Nothing in scope.
- frontend-auditor run 1: 1 CRITICAL + 2 HIGH + 5 MEDIUM + 7 LOW. Fixed in scope:
  (CRITICAL) static no-backend toolbar tabs linked routes that notFound() → only "All"
  keeps an href, other labels inert spans, dead staticTabSlugs removed; (HIGH) tab targets
  >=44px wide on mobile; (HIGH) ProductInfo WhatsApp CTA digit-validated candidate chain —
  no recipient-less wa.me/?text=, CTA omitted when no digits; (MEDIUM) ProductGallery []
  renders neutral "No image" panel not the static set; (MEDIUM) category page renders the
  shared CollectionsToolbar with activeSlug (DESIGN §8 filter row + active tab);
  (MEDIUM) generateMetadata per category (title/description no longer duplicated);
  (MEDIUM/LOW) unused whatsappNumber prop removed from WhatsAppButton, stale site.ts
  comment corrected (comment-only edit left UNstaged — src/config/site.ts outside the
  owner stage list).
- frontend-auditor run 2 (re-verification, cap reached): all 7 confirmed FIXED, 0 NOT
  fixed. New MEDIUM from my own px-2.5 fix (first tab label 10px inboard on mobile) + 2
  LOWs (inert labels affordance — preview-mode trade-off; JSX indentation). Fixed:
  right-only tab padding pr-5 md:pr-0 (390px measured: label left = hero left = 24px,
  "All" 46x44px, no h-scroll, 0 errors) + indentation corrected. LOWs recorded in
  docs/TASKS.md §7.
- Final verification after last edit: tsc --noEmit 0, lint 0, build 24/24.
- Re-staged the owner list after the QA fixes; docs/TASKS.md + frontend-edits.md +
  src/config/site.ts (comment-only) remain UNstaged per owner directive.

## Phase 3.5 — Admin login, resumed session + second QA pass (appended 2026-12-16)

### Task and reconciliation
Replicate the Stitch Admin Login export on `/admin/login`, wire `signIn()`,
Playwright-verify UI / invalid-login error / valid-login redirect, stage without
commit. This session was interrupted mid-flight; the owner's commit `bbb01a0`
completed Steps 2–4 (login files + NEXT_REDIRECT fix + `phase3.5-01…04`
screenshots), so the resume verified and hardened rather than duplicated.
Canonical screenshots confirmed on disk: 01 1440×1307, 02 1440×1377,
03 1440×1195, 04 390×1803. The row-346 `phase3.5-02` working-tree anomaly was
resolved here (`git checkout --` restored the committed 109,763 B proof).
`public/.raw/` and temp crops were already cleaned; the temp export static
server on :8099 was killed. TOTP bypass confirmed untouched
(`BYPASS_AAL2_TEMPORARILY = true` in both server files; `git diff HEAD --
src/server/` = none).

### QA chain (both auditors; frontend re-verified ONCE — cap reached)
- frontend-auditor run 1: 0 CRITICAL / 0 HIGH / 4 MEDIUM / 5 LOW.
- security-risk-assessor: 0 CRITICAL / 0 HIGH / 1 MEDIUM / 3 LOW / 1 INFO.
  The MEDIUM (no app-layer rate limit on `signIn`) is backend-owned
  (`src/server/auth-actions.ts`) and already recorded in TASKS.md row 341;
  all LOWs already recorded in rows 341/343 — no new handoffs.
- In-scope fixes applied, then re-verified by frontend-auditor run 2:
  **7/7 PASS, 0 regressions** — focus-visible rings (show-password toggle +
  both header links, Footer/Input token pattern), `id="login-error"` +
  conditional `aria-invalid`/`aria-describedby` on both inputs (live a11y
  snapshot shows `[invalid]` on both fields after a failed sign-in), logo
  Link `p-1` → 48px hit area (DESIGN §10), `strokeWidth={1.5}` on all five
  Lucide icons (DESIGN §6), stuck-button guard (`setPending(false)` out of
  the `!result.ok` branch), `aria-busy={pending}`, metadata `description`,
  stale route-group comment corrected. This closes the owner's deferred
  LOWs 1–3 from TASKS.md row 342.
- Deliberately unchanged: title-case labels (per the Stitch export —
  documented deviation vs the repo's uppercase forms) and the NEXT_REDIRECT
  digest swallow (owner-verified live; narrow-to-allowlist noted for future
  Next.js upgrades).

### Verification (real output)
- `pnpm exec tsc --noEmit` → 0 errors; `pnpm lint` → clean (after every
  edit round).
- `pnpm build` NOT run: a concurrent dev server plus the owner's in-flight
  route-group move would make the result meaningless (owner's row 342
  records tsc/lint green for this task).
- `pnpm test`: no script exists.
- Playwright re-check after fixes: invalid login renders the generic banner
  and `[invalid]` fields; page renders with no console errors from these files.

### Staged (no commit, no push)
- `src/app/(admin)/admin/login/page.tsx` + `login-form.tsx` — the owner's
  stage-list path `src/app/admin/login/` no longer exists (staged route-group
  rename), so the current `(admin)` path was staged; content includes the QA
  fixes above.
- `docs/TASKS.md` two session rows appended (unstaged, alongside the owner's
  in-flight edits).
- NOT touched: `src/server/**`, the owner's untracked `(admin)`/`(public)`
  layouts and root `layout.tsx`, and the untracked `phase3.5b-*` screenshots.
