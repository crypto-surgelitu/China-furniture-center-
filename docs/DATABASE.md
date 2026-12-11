# docs/DATABASE.md — China Furniture Center data model and access rules

Owner: backend agent (AGENTS.md Section 14). Newest information first.

## 2026-12-10 `bookings.reference`

`supabase/migrations/20261209120000_add_booking_reference.sql` adds nullable
`bookings.reference` `VARCHAR(20)` with a unique constraint
(`bookings_reference_key`). The public tracker (`/track`) resolves a reference
to exactly one record, so uniqueness is a data invariant, not a display nicety.
Nullable because every booking created before this migration predates the
column; Postgres allows multiple NULLs in a unique index, so the legacy rows do
not collide.

Shape: `BKG-` plus 6 upper-case hex characters (for example `BKG-3F9A02`).
`submitBooking` generates and writes it in the same transaction as the booking;
`prisma/backfill-booking-reference.ts` is the idempotent one-off backfill
(dry-run supported; it only reads rows whose `reference` is still NULL; counts
and collision retries are logged, never a reference or personal data).

The tracker resolver (`src/features/tracking/queries.ts`) queries `deals` first
and then `bookings`; the discriminator is added in code because Prisma cannot
return a literal from `select`. During the rollout window the resolver treats a
Prisma `P2022` on `bookings.reference` as "no booking match", so RES- lookups
keep working before the SQL is applied. `Bookings` RLS is unchanged (enabled,
zero policies, default deny); the tracker reads through Prisma with the
database owner role and authorises with its signed session token.

**Status: migration written, not applied.** `prisma/_test-track-lookup.ts`
proves the RES- and unknown-reference paths against the live database and
reports the booking branch as PENDING until the owner applies the SQL in the
Supabase SQL Editor and runs the backfill.

## 2026-12-08 `bookings.customerId` FK

`supabase/migrations/20261208120000_add_booking_customer_fk.sql` adds nullable
`bookings.customerId` TEXT with a foreign key to `customers.id`
(`ON DELETE SET NULL`, `ON UPDATE CASCADE`) and the `bookings_customerId_idx`
index. The column is nullable because every existing booking predates the
relation; the booking keeps its own contact snapshot
(`customerName` / `customerEmail` / `customerPhone`), so a `SET NULL` never
erases the submitted details. The column is TEXT, matching every other id in
this database (the task's `VarChar(30)` snippet would have been the only
varchar id column).

`submitBooking` (`src/features/booking/actions.ts`) now resolves the customer
in the same transaction as the booking: case-insensitive email first, then
phone in either accepted Kenyan format, otherwise it creates a customer with
source `WEBSITE`. Reads use the relation instead of matching contact strings;
email/phone matching is deprecated. The one-off backfill is
`prisma/backfill-booking-customerIds.ts` (the task named `scripts/`, which the
backend edit allowlist does not cover): dry-run scanned 2 unlinked bookings,
both matched; the real run linked 2 with 0 unmatched; a second run linked 0,
confirming idempotency. Live recheck after the run: 2 linked / 0 unlinked.

**Applied 2026-12-08 via the Supabase MCP `apply_migration` tool** (name
`add_booking_customer_fk`); the column, index and constraint were verified in
`information_schema` / `pg_indexes` after applying. `prisma migrate dev` was
deliberately not run: there is no `prisma/migrations` history and Prisma would
detect drift and offer to reset the live database. RLS is unchanged —
`bookings` still has RLS enabled with zero policies (default deny); Prisma
access bypasses RLS and every query/action keeps its own `checkStaff()` guard.

## 2026-12-07 security hardening

`supabase/migrations/20261207110000_security_hardening.sql` sets the
`trade-in-photos` bucket private, adds the partial case-insensitive unique
index `customers_email_lower_key` for non-null emails on live customers, and
adds nullable `deals.consentGivenAt`. The migration file's header records that
it was applied through Supabase MCP on 2026-12-07. That remote state could not
be rechecked in this session because no Supabase MCP tool or CLI was available;
do not treat this entry as a fresh live verification or reapply the migration
without first checking migration history.

The owner confirmed that application-table RLS remains enabled and
default-deny, with no anonymous policies. Public forms continue through
validated, rate-limited server actions; adding anonymous PostgREST writes
would bypass those controls. Leaked-password protection is a Supabase Auth
project setting, separate from this SQL migration, and remains unverified.

**Scope note (read this before trusting anything below):** table DDL is
currently *not* in this repository. The live database was introspected into
`prisma/schema.prisma`, which is the ORM view of it, and
`supabase/migrations/` held no table migration until Phase 5a. That is a known
HIGH-severity gap recorded in `docs/TASKS.md` ("`supabase/migrations/` and
`supabase/seed.sql` are both empty while the live database holds 25 vehicle
rows") and it is the reason the `veh_001`-vs-`cuid` mismatch reached a shipped
validator. Nothing in this file is invented: it describes what Phase 5a added,
what Phase 7b added, and what can be verified.

---

## 1. Storage buckets (Phase 5a)

Migration: `supabase/migrations/20261202121500_storage_buckets_and_policies.sql`.

| Bucket | Public | Size limit | Allowed MIME types | Purpose |
|---|---|---|---|---|
| `vehicle-photos` | **yes** | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Listing photography (AGENTS.md Section 8) |
| `client-documents` | **no** | 8 MB | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` | ID, KRA PIN, finance papers, proofs of payment |
| `trade-in-photos` | **no** | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Valuation photos from the public sell/trade-in form (Phase 2) |

Both buckets are created with `insert ... on conflict (id) do update`, so the
migration is safe to re-run. The migration aborts if `storage.objects` does
not have RLS enabled: without it every policy below would be inert and client
documents would be readable through the Storage API.

### Storage policies (`storage.objects`)

Role predicate used by every write policy and by the private bucket's read
policy:

```sql
coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
  in ('ADMIN', 'owner', 'manager', 'accounts', 'sales')
```

`app_metadata` is server-controlled. `user_metadata` is **never** used: the
signed-in user can write it, so trusting it would let any account grant itself
access to client documents (same rule as `src/server/auth/guards.ts`).

| Bucket | `select` | `insert` | `update` | `delete` |
|---|---|---|---|---|
| `vehicle-photos` | `anon`, `authenticated` (public bucket) | staff | staff | staff |
| `client-documents` | staff | staff | staff | staff |
| `trade-in-photos` | staff | `anon` (this bucket only) + staff | staff | staff |

"Staff" is the five-role list above (DESIGN.md Section 7.4 plus the seeded
`ADMIN` value). There is **no** `anon` policy on `client-documents`: absence of
a policy is the default deny. `trade-in-photos` (Phase 2) is the reverse of
`client-documents` on inserts: the anonymous role may upload into that one
bucket so the public sell/trade-in form can upload directly from the browser,
but it has no `anon` read policy, so submitted valuation photos are never
publicly readable.

Access to private objects at runtime is through short-lived signed URLs
(5 minutes), issued by `src/server/storage/photo-uploads.ts` after
`checkStaff()` has passed in the calling action.

### Applied or not?

**Not applied to the live project by Phase 5a.** The file is committed;
running it is a remote-database change that needs the owner's approval
(AGENTS.md Section 10.5). `docs/TASKS.md` tracks it.

### Known gaps (open HIGH, `docs/TASKS.md`)

- **No access trail.** There is no `documents` table and no `audit_log` table,
  so a stored object cannot be linked to a deal, attributed to an uploader or
  audited on read/delete. AGENTS.md Section 8 requires those rows. Recommended
  shape is in the Phase 5a post-audit table in `docs/TASKS.md`.
- **Uploads are staff-guarded, not audited.** `uploadPhoto` / `deletePhoto`
  check the session and role and constrain the object path, but nothing is
  written down.
- **Transport limit vs bucket limit.** The buckets allow 8 MB, while Next 14's
  default server-action body cap is 1 MB; the 1–8 MB band is currently
  unreachable through `uploadPhoto`. Fix belongs in `next.config.mjs` (shared
  file) or an `/api/uploads` route handler.

---

## 2. Table access (verified 2026-12-02 against the live project)

- **Thirteen application tables are represented by the current migrations:**
  the six
  original tables (`users`, `vehicles`, `saved_vehicles`, `bookings`,
  `enquiries`, `sell_submissions`) plus `customers`, `deals`, `payments`,
  `costing_items`, `shipments`, `settings` and `vehicle_requests`. The Phase
  5a check (2026-12-02)
  found only the first six; the newer six were verified with
  `information_schema.tables` on 2026-12-05. Nothing else from DESIGN.md
  Section 7 (documents, financing, viewings, vehicle requests, data requests,
  updates) exists yet.
- **The repository schema matches the live database (Phase 7b):**
  `prisma/schema.prisma` models `Customer` (`customers`) and `Deal` (`deals`)
  plus their enums, and `supabase/migrations/
  20261202220500_add_customers_and_deals.sql` created them. **Applied**
  (recorded in `supabase_migrations.schema_migrations`; verified 2026-12-05).
  The Phase 7b queries in `src/features/deals/queries.ts` and
  `src/features/customers/queries.ts` therefore return live rows.
- **Vehicle extra fields (Phase 9A):** `prisma/schema.prisma` models
  `engineSize`, `drivetrain`, `colour`, `seats`, `doors`, `negotiable`,
  `newArrival` and `features` on `Vehicle`, and
  `supabase/migrations/20261204151700_add_vehicle_extra_fields.sql` adds the
  columns. **All eight verified present in the live `vehicles` table on
  2026-12-05**, though the file is not recorded in
  `supabase_migrations.schema_migrations`. All eight are nullable or have
  database defaults, so `createVehicle` keeps working before and after the
  migration (it sends the new columns only when a value is present).
- **RLS was verified enabled with zero policies on the original twelve tables**
  using `pg_class.relrowsecurity` / `pg_policies` on 2026-12-05.
  `vehicle_requests` was added with RLS enabled and zero policies by its
  migration. The security-hardening migration adds no application-table
  policies. With RLS on and no policy, the `anon` and `authenticated`
  Supabase paths are default-deny: the public site cannot read `vehicles`
  through the Supabase client, and it does not try to. The owner confirmed
  retaining this default-deny boundary for this task; add role-specific
  policies only alongside an explicitly approved Supabase-client access path.
- **Application access is Prisma.** Every read and write in `src/features/**`
  goes through Prisma with `DATABASE_URL`, which is the database superuser
  connection, so **Prisma bypasses RLS**. The owner decision on that is still
  open (`docs/DECISIONS.md`, 2026-12-01 "Prisma and RLS"). Until it is ruled,
  every server action and query must keep checking the session and role itself
  via `checkStaff()` / `requireRole()` — which they do.
- **Soft delete is partial in the live database.** `deletedAt` exists on
  `customers`, `deals`, `payments` and `costing_items` (verified 2026-12-05);
  none of the six original tables has it. The repository schema defines it on
  those four models only. AGENTS.md Section 8 also requires soft delete for
  documents; there is no `documents` table yet.

---

## 2.1 Payments, costing and shipments (Phase 3 — applied 2026-12-05)

Added 2026-12-04. `prisma/schema.prisma` models `Payment` (`payments`),
`CostingItem` (`costing_items`) and `Shipment` (`shipments`);
`supabase/migrations/20261204120000_add_payment_costing_shipment.sql` creates
them. **Applied**: all three tables exist in the live project (verified
2026-12-05). The file itself is not recorded in
`supabase_migrations.schema_migrations`, so a future `supabase db push` would
re-run it; it is not written with `IF NOT EXISTS` guards, so repair the ledger
or mark it applied before pushing.

`payments.status` (`PaymentStatus`) and `payments.approvedAt` were added
2026-12-05 by `supabase/migrations/20261205103156_add_payment_status.sql`
(applied and recorded; see Section 3).

| Table | Key columns | Foreign key | Indexes |
|---|---|---|---|
| `payments` | `id`, `dealId`, `amount DECIMAL(14,2)`, `method`, `reference`, `note`, `status PaymentStatus` default `PENDING_VERIFICATION`, `approvedAt`, `createdAt`, `updatedAt`, `deletedAt` | `dealId -> deals(id)` ON DELETE RESTRICT | `dealId`, `createdAt`, `status` |
| `costing_items` | `id`, `vehicleId`, `category`, `description`, `amount DECIMAL(14,2)`, `paid`, `createdAt`, `updatedAt`, `deletedAt` | `vehicleId -> vehicles(id)` ON DELETE RESTRICT | `vehicleId` |
| `shipments` | `id`, `vehicleId`, `status` default `'pending'`, `origin`, `destination`, `vessel`, `eta`, `note`, `createdAt`, `updatedAt` | `vehicleId -> vehicles(id)` ON DELETE RESTRICT | `vehicleId`, `status`, `createdAt` |

RLS is enabled on all three with zero policies (default deny), matching the
existing tables. Prisma bypasses RLS, so the query layer must enforce roles
itself; costing must use `FINANCE_ROLES` because `STAFF_ROLES` includes
`sales` (DESIGN.md Section 7.4).

**Deliberate scope gaps (tracked in `docs/TASKS.md`):** this migration
implements the owner's Phase 3 field list, not the full DESIGN.md Section 7
shape. `Payment` has `status` and `approvedAt` now but still no `paidAt`,
`proofUrl`, `receivedBy` or `receiptUrl`; `CostingItem` has no `currency`,
`exchangeRate`, `incurredOn` or `receiptUrl`; `Shipment` has no `supplierRef`,
`arrivedAt` or `documents[]` and uses a free-text `status` rather than the
Section 7.2 stage list. `method` and `category` remain `TEXT` with no enum or
CHECK constraint; `payment.status` is now a `PaymentStatus` enum, so the
database rejects an unknown payment status. There is still no audit-log table,
so payment approval records `approvedAt` but not who approved it.

---

## 2.2 Single-row business settings (applied 2026-12-05)

`prisma/schema.prisma` models `Settings` (`settings`) and
`supabase/migrations/20261205110454_add_settings.sql` creates it. **Applied**
and recorded as version `20261205110454`. The migration seeds exactly one row
with the fixed id `00000000-0000-0000-0000-000000000001`, so `saveSettings`
(`src/features/admin/actions.ts`) can upsert the same row without a
read-then-create race. Contact fields are seeded with the same bracketed
placeholders as `src/config/site.ts`; the owner replaces them through the
settings screen (AGENTS.md Section 2).

| Column | Type | Notes |
|---|---|---|
| `id` | `TEXT` primary key | Fixed seeded id, not a generated uuid, so the row is addressable |
| `businessName`, `phone`, `whatsapp`, `email`, `address`, `city`, `country` | `TEXT NOT NULL` | Contact details; defaults use placeholders |
| `currency` | `TEXT NOT NULL` | Default `KES`; validated as a 3-letter code by `saveSettingsSchema` |
| `timezone` | `TEXT NOT NULL` | Default `Africa/Nairobi`; validated as an IANA zone |
| `dateFormat` | `TEXT NOT NULL` | Default `DD/MM/YYYY`; one of `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD` |
| `notifyEnquiries`, `notifyBookings`, `notifyReservations` | `BOOLEAN NOT NULL` | All default `true` |
| `createdAt`, `updatedAt` | `TIMESTAMP(3) NOT NULL` | `updatedAt` is written by Prisma `@updatedAt` |

RLS is enabled with zero policies (default deny). Reads go through
`getSettings()` (finance staff, matching the settings screen guard); writes go
through `saveSettings()`, which is restricted to `owner`, `manager` and the
seeded `ADMIN` role (DESIGN.md Section 7.4). There is no soft delete: this is
configuration, not a furniture or customer record.

---

## 2.3 Vehicle sourcing requests (applied 2026-12-07)

`prisma/schema.prisma` models `VehicleRequest` (`vehicle_requests`) and
`supabase/migrations/20261207120000_add_vehicle_requests.sql` creates it. The
table backs the public "Request a Vehicle" form (DESIGN.md Screen 6D) through
`createVehicleRequest` (`src/features/request/actions.ts`). DESIGN.md Section 7
specifies this model; it did not exist in the database before this change.

**Applied 2026-12-07** through the Supabase MCP `apply_migration` tool and
verified live: 22 columns, primary key, FK, three CHECK constraints and four
indexes present; RLS enabled with zero policies; enum labels
`NEW, SOURCING, FOUND, CLOSED`.

**Version drift (open):** the MCP tool stamps its own version. The remote
history records this migration as version **`20261207070351`** (name
`add_vehicle_requests`), while the repository file is
`20261207120000_add_vehicle_requests.sql`. A future `supabase db push` will
therefore see the file as unapplied and re-run it once — the SQL is idempotent
(`CREATE ... IF NOT EXISTS`, guarded `DO` blocks), so that is a no-op that then
records `20261207120000`. Renaming the file to `20261207070351_…` would remove
the drift but would also rewrite a committed migration filename; that is an
owner decision.

| Column | Type | Notes |
|---|---|---|
| `id` | `TEXT` primary key | Prisma `cuid()` |
| `customerId` | `TEXT NOT NULL` | FK -> `customers.id`, `ON DELETE RESTRICT` (a customer with a request is never hard-deleted) |
| `make` | `TEXT NOT NULL` | Required by the contract |
| `model`, `bodyType`, `fuelType`, `transmission`, `colour`, `timeline`, `contactMethod`, `notes` | `TEXT NULL` | Free-text preferences; `bodyType`/`fuelType` are deliberately text, not the `vehicles` enums, because a request may be for "any" or for a body type the enum does not carry |
| `yearFrom`, `yearTo` | `INTEGER NULL` | `CHECK` (`yearTo >= yearFrom` when both are present) |
| `budgetMin`, `budgetMax` | `DECIMAL(14,2) NULL` | Money is never a float (AGENTS.md Section 8); `CHECK` non-negative and `budgetMax >= budgetMin` |
| `assetFinance` | `BOOLEAN NOT NULL` | Default `false`; the visitor wants finance help |
| `importOk` | `BOOLEAN NOT NULL` | Default `false`; an import is acceptable |
| `status` | `VehicleRequestStatus NOT NULL` | Default `NEW`; enum `NEW`, `SOURCING`, `FOUND`, `CLOSED` (DESIGN.md Section 7's new/sourcing/found/closed) |
| `createdAt`, `updatedAt` | `TIMESTAMP(3) NOT NULL` | `updatedAt` written by Prisma `@updatedAt` |
| `deletedAt` | `TIMESTAMP(3) NULL` | Soft delete; customer records are never hard-deleted |

Indexes: `customerId`, `status`, `createdAt` (the admin enquiries screen filters
on status and sorts newest first).

RLS is enabled with zero policies (default deny), matching every other
application table. There are no Supabase-role policies to write yet because all
application access goes through Prisma with the database owner role; adding
anon/authenticated policies would expose rows to the PostgREST surface without
a consumer. Consent is required by the Zod contract but has no column to
persist — the same open gap as the contact, booking and sell forms.

---

## 3. Migration log

| Date | File | Change | Applied |
|---|---|---|---|
| 2026-12-10 | `20261209120000_add_booking_reference.sql` | Adds nullable `bookings.reference` `VARCHAR(20)` with unique constraint `bookings_reference_key`; no RLS change. Idempotent. | **No** — written 2026-12-10, owner applies via the Supabase SQL Editor, then runs `prisma/backfill-booking-reference.ts` (dry-run first) |
| 2026-12-08 | `20261208120000_add_booking_customer_fk.sql` | Adds nullable `bookings.customerId` TEXT, FK -> `customers(id)` `ON DELETE SET NULL ON UPDATE CASCADE`, and `bookings_customerId_idx`; keeps the booking contact snapshot; no RLS change. Idempotent. | **Yes** — applied 2026-12-08 via the Supabase MCP `apply_migration` tool; column, index and constraint verified live; backfill linked 2/2 existing bookings (second run 0) |
| 2026-12-07 | `20261207110000_security_hardening.sql` | Sets `trade-in-photos` private; adds partial unique index `customers_email_lower_key` on `lower(email)` for non-null emails on live customers; adds nullable `deals.consentGivenAt`. Adds no public-table RLS policies; application-table access remains default-deny for Supabase roles. | **Not reverified in this session.** The migration header records application via Supabase MCP on 2026-12-07; this session had no Supabase MCP tool or CLI to check migration history or live objects. |
| 2026-12-07 | `20261207120000_add_vehicle_requests.sql` | Creates `vehicle_requests` and the `VehicleRequestStatus` enum (`NEW`, `SOURCING`, `FOUND`, `CLOSED`); FK to `customers` (`ON DELETE RESTRICT`); `CHECK` constraints on the year and budget ranges; indexes on `customerId`, `status`, `createdAt`; RLS enabled with zero policies (default deny); soft-delete `deletedAt`. Idempotent. | **Yes** — applied 2026-12-07 via the Supabase MCP `apply_migration` tool and recorded as version `20261207070351` (name `add_vehicle_requests`); table, constraints, indexes, RLS and enum verified live. See the version-drift note in Section 2.3. |
| 2026-12-05 | `20261205110454_add_settings.sql` | Creates `settings` (single row, fixed id) with business contact details, `currency` default `KES`, `timezone` default `Africa/Nairobi`, `dateFormat` default `DD/MM/YYYY` and three notification booleans default `true`; seeds the China Furniture Center row with placeholder contact values; enables RLS with no policies. Idempotent. | **Yes** — applied 2026-12-05 via Supabase tooling and recorded as version `20261205110454`; table, columns and seed row verified live |
| 2026-12-05 | `20261205103156_add_payment_status.sql` | Adds the `PaymentStatus` enum (`PENDING_VERIFICATION`, `CONFIRMED`, `FAILED`, `REFUNDED`), `payments.status` (NOT NULL, default `PENDING_VERIFICATION`), `payments.approvedAt` and the `payments_status_idx` index. Idempotent. | **Yes** — applied 2026-12-05 via Supabase tooling and recorded as version `20261205103156`; verified columns, enum values and index live |
| 2026-12-04 | `20261204151700_add_vehicle_extra_fields.sql` | Adds `engineSize`, `drivetrain`, `colour`, `seats`, `doors`, `negotiable`, `newArrival`, `features` to `vehicles`; single atomic `ALTER TABLE`, `IF NOT EXISTS` so it is safe to re-run | Objects verified live 2026-12-05; file not recorded in `supabase_migrations.schema_migrations` |
| 2026-12-04 | `20261204120000_add_payment_costing_shipment.sql` | Creates `payments`, `costing_items` and `shipments`; FK + lookup indexes; RLS enabled with zero policies (default deny); `deletedAt` on payments and costing items | Objects verified live 2026-12-05; file not recorded in `supabase_migrations.schema_migrations` |
| 2026-12-03 | `20261203115800_add_trade_in_photos.sql` | Adds `photos TEXT[] DEFAULT ARRAY[]::TEXT[]` to `sell_submissions` (Phase 2, valuation photo URLs) | No — pending owner approval |
| 2026-12-03 | `20261203120000_add_trade_in_storage_policy.sql` | Creates the private `trade-in-photos` bucket (8 MB, image MIME limit) with an `anon` INSERT-only policy plus staff select/insert/update/delete policies | No — pending owner approval |
| 2026-12-03 | `20261203000000_add_public_auth_trigger.sql` | `handle_new_user()` provisions a public `users` row (role CUSTOMER) for every new `auth.users` insert | Yes — recorded in `supabase_migrations.schema_migrations` |
| 2026-12-02 | `20261202220500_add_customers_and_deals.sql` | Creates `customers` and `deals` tables, `CustomerSource` / `DealType` / `DealStage` enums, FK + lookup indexes, RLS enabled on both (zero policies = default deny). Soft-delete `deletedAt` columns on both. | Yes — recorded in `supabase_migrations.schema_migrations`; both tables verified live 2026-12-05 |
| 2026-12-02 | `20261202121500_storage_buckets_and_policies.sql` | Creates `vehicle-photos` (public) and `client-documents` (private) buckets and their RLS policies | Yes — recorded in `supabase_migrations.schema_migrations` |
