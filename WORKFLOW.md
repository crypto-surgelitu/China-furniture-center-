# QA Workflow — China Furniture Center

Every task follows this loop. It replaces the old audit-log files; there is no separate QA directory and no running edit log.

## 1. Build

One screen or one task at a time, smallest sufficient change, inside the owning agent's area (AGENTS.md Section 4). Read the task spec in `DESIGN.md` and the contract in `src/features/*/schemas.ts` before writing code.

## 2. Self-check

Before claiming a task is done, run what exists and report the real output:

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Visual check at 360, 390, 768, 1024, 1280 and 1440px against `DESIGN.md`.
- Loading, empty, error and success states.
- WCAG AA, keyboard navigation, visible focus, labels and alt text.

## 3. Independent audit

Invoke the relevant read-only auditor (`frontend-auditor`, `backend-auditor`, or `security-risk-assessor`) on the completed change. The auditor reports findings back to the main agent; it does not edit source code.

## 4. Fix and record

- Resolve CRITICAL and HIGH findings before starting new work. If a finding is out of scope for the current agent, hand it off per AGENTS.md Section 11.
- Record the task status and outcome in the board in `docs/TASKS.md` (status plus a short note). That board is the single source of truth for progress.
- Record architectural choices and any approved deviation in `docs/DECISIONS.md`.
- Update the affected docs in the same change that makes them stale (`docs/DATABASE.md`, `docs/API.md`, `README.md`).

## 5. Close

A task is done only when the definition of done in AGENTS.md Section 18 is satisfied and the summary in Section 16 is delivered. Do not weaken, skip or delete a failing test to close a task.
