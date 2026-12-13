# frontend-edits.md — handoff notes for the next frontend agent

> Read this file first, then `docs/TASKS.md` (§7 = open decisions, §8 = next task).
> Owner of these files: **frontend agent**. Nothing here is committed unless `git status` says so.

**Last updated:** 2026-12-12 (WhatsApp env-var wiring + Stitch re-alignment staging session)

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
