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
