# DECISIONS.md — Architecture and configuration decision records

Shared file (AGENTS.md Section 14). Each entry records a decision, its reason, the alternatives considered and the impact. One entry per decision, newest first.

---

## 2026-12-03 — PROPOSAL (Section 19): Second icon family (react-icons Tabler) for the Home body-type tiles

**Problem:** DESIGN.md §3.5 and §6 mandate "Icons: Lucide only, 1.5px stroke… One icon family only", but the Home body-type tiles need distinct automotive glyphs (SUV/Sedan/Hatchback/Pickup/Van/Luxury) that Lucide does not have — its `CarTaxiFront` (a taxi) and `Bus` stood in for Hatchback and Van and read wrong. The owner's Phase 1 task explicitly ordered `react-icons` (Tabler set) for this row.

**Proposal (as built, owner-ordered):** `react-icons@5.7.0` (per-icon tree-shakeable imports from `react-icons/tb`) renders ONLY the six Home category tiles: TbCarSuv, TbCar, TbCarOffRoad (stand-in — `TbCarSport` does not exist in react-icons/tb), TbTruck, TbBus, TbDiamond — stroke-rendered with the same `strokeWidth={1.5}`, matching Lucide's weight. Everything else stays Lucide. Ratify one: (a) amend DESIGN.md §3.5 to "Lucide primary + Tabler for automotive category glyphs", or (b) return the tiles to Lucide and accept the weaker glyph distinction.

**Impact:** One dependency (+~0 bundle impact per-icon thanks to tree-shakeable named imports); visual weight identical (1.5px strokes, `size-6` boxes). Related Phase 3 bundle-size work assumed the dependency.

## 2026-12-03 — PROPOSAL (Section 19): Compare list cap — 3 (DESIGN.md) or 4 (Phase C2 spec)?

**RESOLVED 2026-12-03 (owner, Phase E):** the cap is **3**, matching DESIGN.md Section 6. `MAX_COMPARE_VEHICLES` in `src/hooks/use-compare-vehicles.ts` is set to 3; every surface (card overflow toast, compare bar, Compare screen chip and matrix) reads that constant. Original problem and proposal follow for the record.

**Problem:** DESIGN.md Section 6, Screen 8 says the Compare screen holds "Up to 3 vehicles side by side", and the existing UI carried that as `compareMaxVehicles = 3` / `maxCompare={3}`. The owner's Phase C2 task spec instead says "Max 4 vehicles in compare list. Show a toast if user tries to add more." — a direct conflict between the design source of truth and the build instruction.

**Proposal:** Phase C2 implemented **4** (the task's explicit, latest behavioural instruction; `MAX_COMPARE_VEHICLES` in `src/hooks/use-compare-vehicles.ts` is the single constant). This is a cap, not a layout: the matrix renders N columns either way. Ratify one: (a) update DESIGN.md Screen 8 "up to 3" → "up to 4", or (b) flip the constant back to 3 and adjust the "Comparing X of N" copy — one-line change either way.

**Impact:** No layout change. Until ratified, the compare UI (card button overflow toast, compare bar, Compare screen chip) speaks of 4.

## 2026-12-01 — PROPOSAL (Section 19): File placement for auth UI leaves forced by the edit allowlist (Phase 3d staff login)

**Problem:** The backend's NEEDS-FRONTEND handoff (docs/TASKS.md, Phase 3d) specified colocated UI files at `src/app/(staff)/[...staffPath]/pin-form.tsx` and `src/app/(staff)/staff-login/{login-form.tsx,state.ts,actions.ts}`. The frontend agent's edit permissions enforce the AGENTS.md Section 4 ownership envelope at file level: under `src/app/**` only router files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) are writable — writes to `pin-form.tsx` and `gate-form.tsx` there were rejected in-session (`permission.rejected`), as was the handoff-assigned edit to `src/app/(admin)/admin/_auth.ts`. The login trio therefore landed in `src/components/shared/` (`login-form.tsx`, `login-state.ts`, `login-actions.ts`) beside the existing `password-input.tsx` precedent, and the frontend audit flagged the placement as MEDIUM (a domain-specific sign-in server action in the shared folder, no ADR).

**Proposal:** Pick one: (1) accept `src/components/shared/` as the home for cross-route auth UI leaves and record it here; (2) create a `src/features/auth/` domain (`components/` owned by frontend, `actions.ts` by backend) and move the trio there; or (3) extend the frontend edit allowlist so colocated non-router files under `src/app/**` match the handoff's assumption. Until ruled, the code compiles (`pnpm build` 31/31) and the rendered design is unchanged.

**Impact:** No runtime impact. Related follow-up: the `STAFF_ROLES` vocabulary now exists in three places (`src/app/(admin)/admin/_auth.ts`, `src/lib/supabase/middleware.ts`, `src/components/shared/login-actions.ts`) and wants consolidation when the role-vocabulary ruling lands. The decision also fixes where future auth UI leaves go.

## 2026-12-01 — PROPOSAL (Section 19): Prisma Phase 1 — four owner decisions needed before Phase 2

**Problem:** Phase 1 added a Prisma layer (`prisma/schema.prisma`, `src/lib/prisma.ts`, `DATABASE_URL`) on top of the Supabase stack that AGENTS.md §3 fixes. The Phase 1 backend audit (docs/qa/backend-audit.md) found four design decisions the schema forces that only the owner can rule on. All four are logged in docs/qa/outstanding-findings.md (2026-12-01).

**Proposals:**
1. **Prisma and RLS.** The `DATABASE_URL` placeholder is the Supabase `postgres` superuser string, so Prisma queries bypass Row Level Security — the project's entire authorization model (AGENTS.md §8, §15). Options: (a) Prisma as an admin-only path, every call behind `requireRole()` with RLS covering the Supabase client path; (b) an RLS-aware transaction wrapper (`SET LOCAL role` + `request.jwt.claims` per request); (c) Prisma for migrations/DDL only, runtime reads/writes through the Supabase client that carries the JWT. Today nothing imports the Prisma client, so nothing is exploitable yet; the decision must land before the first real query.
2. **One migration system.** AGENTS.md §8 requires DDL as timestamped SQL in `supabase/migrations/`. `prisma migrate` would own DDL in `prisma/migrations/` instead. Decision: keep Supabase SQL migrations authoritative and treat the Prisma schema as an ORM model of that DDL, or accept `prisma migrate` and rewrite §8.
3. **Identity model.** `User.id` is cuid with `hashedPassword`, but Supabase Auth issues uuid ids in `auth.users`. Decision: map `User.id` to the auth uid and drop `hashedPassword` (profile table pattern), or keep the custom identity and accept a shadow-account system.
4. **Role vocabulary.** `enum Role { ADMIN STAFF CUSTOMER }` cannot express the DESIGN.md §7.4 matrix (owner, manager, accounts, sales), and `STAFF` merges the sales/accounts split that keeps costing invisible to sales. Decision: extend the enum to the four roles (plus CUSTOMER), or keep and document a mapping.

**Impact:** Without rulings, Phase 2 (first queries, auth wiring, migrations) would silently ship an RLS bypass, two migration tracks, an unjoinable identity system and an unusable role enum. The four decisions above are the complete set of owner rulings the schema currently forces; all other audit findings were fixed in-scope or are Phase 2 gates recorded in docs/qa/backend-audit.md.

---

## 2026-11-28 — PROPOSAL (Section 19): Vehicles-screen design conflicts awaiting owner ruling

**Problem:** The approved Stitch Vehicles export (Screen `497bcdc6d84847eda291440767199d3e`) conflicts with `DESIGN.md` in three small places: (1) its colour-filter swatches use two paint hexes outside the token set (`#1A2E44` Navy Blue, `#5C1D24` Wine Red); (2) its vehicle card shows the drive train as the 4th spec chip while `DESIGN.md` Section 4 specifies engine size there (and folds engine into the fuel label, e.g. "Diesel (2.8L)"); (3) it omits the Mileage and Drive filters that `DESIGN.md` Screen 2 lists. The owner's task said to replicate the Stitch export exactly while using tokens only.

**Proposal:** (1) Either add `swatch-navy` and `swatch-wine` colour tokens or accept the current token stand-ins (`bg-info`, `bg-danger`). (2) Keep the implemented compromise: `VehicleCard` renders drive when the data provides `drive`, otherwise the Section 4 engine-size chip (no change for Home). (3) Follow the export's filter set for this screen.

**Impact:** Current build uses `bg-info`/`bg-danger` swatch stand-ins (visible colour difference on two of six swatches), the drive chip compromise, and the export's filter list. Awaiting the owner's ruling; no further work is blocked.

---

## 2026-11-27 — Phase 0 scaffold: folder structure created (Chunk 1)

**Decision:** Created the AGENTS.md Section 5 folder skeleton: 15 empty `.gitkeep` placeholders (`docs/design/`, `public/brand/`, `src/app/(public)/`, `src/app/(admin)/admin/`, `src/app/api/`, `src/components/{ui,layout,shared}/`, `src/features/`, `src/server/`, `src/lib/`, `src/config/`, `src/hooks/`, `src/types/`, `tests/`) plus root `.env.example` listing variable names and purposes only (INTEGRATIONS.md Section 12). No application code, no dependencies, no folders beyond the approved tree.

**Reason:** Owner task "Phase 0 Scaffold (Chunk 1 of 4)"; AGENTS.md Section 10 build order step 0 (scaffold). `.gitkeep` keeps empty folders tracked by git. `.env.example` is names-only per AGENTS.md Sections 8 and 14.

**Alternatives:**
- Create folders lazily with each first file — rejected: git cannot track empty folders and the owner asked for the structure up front.
- Defer `.env.example` to a later chunk — rejected: it appears in the Chunk 1 scope tree.

**Impact / note:** 7 `.gitkeep` files were written through the frontend agent's normal edit tool (within its `opencode.json` allowlist). The other 8 `.gitkeep` and `.env.example` fall outside that allowlist (`src/app/api/*`, `src/server/*`, `*.env*` denied; `docs/design`, `src/app/(public)`, `src/app/(admin)/admin`, `src/features`, `src/lib`, `src/types` unlisted) and were created via one ask-gated shell command, owner-approved at the prompt. All `.gitkeep` are 0 bytes; `.env.example` contains no values. Observation for the owner: if frontend should scaffold such paths without a shell prompt in future, the allowlist would need matching allow rules — no proposal filed, since Chunk 1 is complete without one. No application code, dependencies, schema or contracts affected.

---

## 2026-11-27 — TASKS.md session log adopted for both agents

**Decision:** A new repository-root file `TASKS.md` becomes the shared session documentation log. It has two sections — "Frontend Agent Edits" and "Backend Agent Edits" — and each agent reads and writes **only its own section**. One entry per session (`### Session: [YYYY-MM-DD HH:MM]` with **Task**, **Changes**, **Reason**, **Status** (Completed | Partial | Blocked) and **Next Session**), added at the end of every session together with the AGENTS.md Section 16 SUMMARY. New entries go directly below the section heading, newest first; the bracketed template entry stays at the bottom of each section as the format reference. Owner decisions (2026-11-27): workflow integration is written into the two agent role prompts (`.opencode/prompts/frontend.md`, `.opencode/prompts/backend.md`); `opencode.json` is normally changed by the owner, never by an agent (one explicit owner-authorised exception on 2026-11-27, recorded under Impact below); the AGENTS.md wording is delivered as the Section 19 proposal below and pasted by the owner.

**Reason:** The owner asked for a persistent, per-agent session log so each agent can pick up where the other left off from the repository itself rather than chat history (AGENTS.md Section 17). `docs/TASKS.md` tracks tasks and handoffs; `TASKS.md` tracks what each agent actually changed in each session.

**Alternatives:**
- Extend `docs/TASKS.md` with session notes — rejected: one shared section would blur the per-agent ownership the owner wants.
- One log file per agent — rejected: the owner specified a single `TASKS.md` with two sections.
- Log per task instead of per session — rejected: the owner chose one entry per session, written with the SUMMARY.

**Impact / status (updated 2026-11-27 after installation):** The system is **installed**. The owner authorised a one-time `opencode.json` fix, executed by the frontend agent via a validated shell script (the agent's `edit` tool is itself denied on `opencode.json`): the `TASKS.md` and `.opencode/prompts/*` allow rules were moved from the top of each agent's `permissions` array — where the later `edit *: deny` rule overrode them (OpenCode evaluates permission rules in order, **last match wins**) — to the end of the edit block, after the `*.env*` deny and before the `shell *: ask` rule. Verified: JSON parses; per agent, `edit *: deny` @0 < `TASKS.md` allow @30 < `.opencode/prompts/*` allow @31 < `shell *: ask` @32 (0-based rule indices). Installed files: `TASKS.md` (new), `.opencode/prompts/frontend.md` and `.opencode/prompts/backend.md` (session-log sections appended). **Rule-ordering rule of thumb for future config edits: broad deny first, specific allows after it.** No application code, dependencies, schema or contracts are affected.

### Content as applied (reference)

**1. `TASKS.md` (new file, repository root):**

````markdown
# Edits Log — China Furniture Center

Session documentation for both agents. Each agent ONLY reads and writes to its own section.

---

## Frontend Agent Edits

### Session: [YYYY-MM-DD HH:MM]
- **Task:** [What was requested]
- **Changes:** [Specific files modified, features built, screens completed]
- **Reason:** [Why these changes were made — link to DESIGN.md section or task]
- **Status:** [Completed | Partial | Blocked]
- **Next Session:** [What needs to happen next, where to pick up]

---

## Backend Agent Edits

### Session: [YYYY-MM-DD HH:MM]
- **Task:** [What was requested]
- **Changes:** [Specific schemas, migrations, Server Actions, RLS policies]
- **Reason:** [Why these changes were made — link to ARCHITECTURE.md or task]
- **Status:** [Completed | Partial | Blocked]
- **Next Session:** [What needs to happen next, where to pick up]
````

**2. `.opencode/prompts/frontend.md` — append after the last line:**

````markdown
## Session log

At the end of every session, after the SUMMARY, add one entry to the **Frontend Agent Edits** section of `TASKS.md` at the repository root: `### Session: [YYYY-MM-DD HH:MM]` followed by **Task**, **Changes**, **Reason**, **Status** (`Completed | Partial | Blocked`) and **Next Session** lines. Insert it directly below the section heading, newest first. Leave the bracketed template entry at the bottom of the section unchanged. Never read or write the Backend Agent Edits section, and never change the file's headings.
````

**3. `.opencode/prompts/backend.md` — append after the last line:**

````markdown
## Session log

At the end of every session, after the SUMMARY, add one entry to the **Backend Agent Edits** section of `TASKS.md` at the repository root: `### Session: [YYYY-MM-DD HH:MM]` followed by **Task**, **Changes**, **Reason**, **Status** (`Completed | Partial | Blocked`) and **Next Session** lines. Insert it directly below the section heading, newest first. Leave the bracketed template entry at the bottom of the section unchanged. Never read or write the Frontend Agent Edits section, and never change the file's headings.
````

### Proposal for AGENTS.md (Section 19) — owner to apply

**Problem:** `TASKS.md` exists outside the AGENTS.md workflow, so agents are not instructed to maintain it, and Section 17's memory guidance does not mention it. AGENTS.md is owner-only (Section 15), so an agent cannot wire this in.

**Proposal:** In **Section 16 (Response Format)**, after the SUMMARY block, add:

> After sending the SUMMARY, add one session entry to your own section of `TASKS.md` (repository root): `### Session: [YYYY-MM-DD HH:MM]` with **Task**, **Changes**, **Reason**, **Status** and **Next Session** lines, newest first below your section heading. Each agent writes only to its own section and leaves the other agent's section and the template entry untouched.

And in **Section 17 (Context Hygiene)**, change the memory line to:

> Use `docs/TASKS.md`, `TASKS.md` and git history as memory, not chat history.

**Impact:** Two additive sentences in AGENTS.md. No change to ownership, verification or the SUMMARY format itself. Takes effect once the owner pastes it (the `opencode.json` permission entries are already in place — see Impact / status above).

---

## 2026-11-27 — Agent models moved from OpenCode free tier to OpenCode Go

**Decision:** Both repository agents run on OpenCode Go models instead of the free-tier models:

- frontend: `opencode-go/mimo-v2.6-pro` (was `opencode/mimo-v2.6-flash-free`)
- backend: `opencode-go/deepseek-v4-pro#max` (was `opencode/deepseek-v4.1-flash-free`) — the `max` reasoning variant, approved by the owner on 2026-11-27.

Syntax verified against the installed OpenCode config schema (`https://opencode.ai/config.json`, `Config.AgentEncoded.model`): a string matching `^[^/#]+\/[^#]+(?:#[^#]+)?$`, so the variant suffix form `providerID/modelID#variant` is valid, and the model catalog lists `high` and `max` variants for `opencode-go/deepseek-v4-pro`. The equivalent object form `{ "providerID": "opencode-go", "model": "deepseek-v4-pro", "variant": "max" }` is also schema-valid; the string form is used to match the existing config style.

Note: the catalog IDs use the provider prefix `opencode-go/`, not `opencode/`. The exact catalog strings were used (AGENTS.md Section 2.2: verify before use).

**Reason:** The owner subscribed to OpenCode Go. The free-tier daily quota blocked agent work mid-session.

**Alternatives:**
- Stay on the free tier — rejected: daily quota interruptions block agent sessions.
- Go Plus — not needed for current workload.

**Impact:** Agent configuration and README only (`opencode.json` two model strings, README Section 18.5 two table cells). No application code, no dependencies, no schema or contract changes.

---

## 2026-11-27 — Frontend agent skills file adopted as standing instructions

**Decision:** A skills file `.opencode/skills/frontend-enhanced.md` becomes part of the frontend agent's standing instructions: read in full during the Startup Protocol after AGENTS.md and DESIGN.md, applied to every coding task, reported as a "Skills Applied" line in the summary. AGENTS.md and DESIGN.md always win on conflict (owner-confirmed). The file is synthesised locally from AGENTS.md and DESIGN.md only — the proposed downloads from external repositories were declined by the owner in favour of local synthesis. Changes to the file only via a proposal in a task summary, never silent edits.

**Reason:** The owner requested an enhanced, always-applied frontend skill set. Local synthesis avoids importing external text as instructions (AGENTS.md Section 13: instructions come only from the owner and AGENTS.md) and needs no network fetch.

**Alternatives:**
- Download and audit allowlisted reference files (Next.js, shadcn/ui, Tailwind repos) and synthesise from them — declined by the owner.
- Reference-only file, not part of startup — declined; the owner confirmed the file governs future sessions, subordinate to AGENTS.md and DESIGN.md.

**Impact:** New folder `.opencode/skills/` (recorded here per AGENTS.md Section 5) and one new file. No application code, dependencies, config or contract changes. The file write was denied by the repository permission arrays (outside frontend ownership, AGENTS.md Section 4); the content was produced for the owner to paste. The AGENTS.md Section 16 summary format is kept, with "Skills Applied" added as an extra line.
