# docs/API.md — KHANS TRADING Ltd API reference

Backend surface: server actions for app mutations, route handlers only for
webhooks, uploads, callbacks — and, as of Phase 3d, the staff access gate.
All mutations return the typed `{ ok: true, data } | { ok: false, error }`
shape (AGENTS.md Section 7); internal errors are never leaked.

---

## Staff access gate (Phase 3d auth hardening)

The staff login moved from `/admin/login` (which now returns **404**) to a
hidden, environment-driven path (`STAFF_LOGIN_PATH`, default
`/staff-access`; the live `.env.local` uses `/staff/login`). Before the
credentials form is shown, staff must pass a PIN gate.

### `POST /api/staff-gate`

Verifies the pre-login PIN and sets the gate cookie.

- **Body (JSON, Zod-validated):** `{ "pin": string }` (1–64 chars)
- **Rate limits:** per-IP 5 attempts / 10 minutes (sliding window) **and** a
  global backstop of 60 attempts / 10 minutes across all clients. On exceed:
  `429` + `Retry-After` header, body
  `{ ok: false, error: { code: "RATE_LIMITED", message } }`.
- **Comparison:** constant-time (`timingSafeEqual` over SHA-256 digests —
  `src/server/security/constant-time.ts`) against `STAFF_GATE_PIN`.
- **Responses (all `Cache-Control: no-store`):**
  - `200` `{ ok: true, data: { verified: true } }` + sets
    `staff_gate_verified=<token>` where the token is **HMAC-SHA256-signed
    and bound to the client IP** (`<expiry>.<signature>` over
    `staff-gate|<expiry>|<ip>`, keyed by `STAFF_GATE_PIN` — see
    `src/server/security/staff-gate.ts`). Cookie: `HttpOnly`, `Secure` in
    production, `SameSite=Lax`, `Path=<STAFF_LOGIN_PATH>`, `Max-Age=600`
    (10 minutes).
  - `400` `{ ok: false, error: { code: "VALIDATION", message: "Enter the access PIN." } }`
  - `401` `{ ok: false, error: { code: "INVALID_PIN", message: "Incorrect PIN." } }`
    (identical message for every failure; never echoes the configured value)
  - `405` on `GET`, with `Allow: POST`
  - `429` rate limited (above)
  - `503` `{ code: "NOT_CONFIGURED" }` when `STAFF_GATE_PIN` is unset or
    below 6 characters — the gate fails closed (issuer AND verifier enforce
    the same minimum).
- **PIN secrecy:** `STAFF_GATE_PIN` is server-only. It is never in a
  `NEXT_PUBLIC_` variable, never in the client bundle, and never in the HTML
  source. The gate cookie cannot be forged: readers verify the HMAC
  server-side and require the same client IP.

### Gate cookie trust model

The cookie value is not a constant and not transferable between clients.
Verification happens in two places, both server-side:

- **The login page** (server component) renders the credentials form only
  after `verifyGateToken(cookieValue, ip)` returns true, where `ip` is read
  from the `x-staff-client-ip` request header **stamped by the middleware**
  (client-supplied values are overwritten).
- **The middleware** enforces the same check on `POST <STAFF_LOGIN_PATH>`:
  an invalid, expired, foreign-IP or missing token → `403 GATE_REQUIRED`
  before the login action runs. The credentialed phase is then rate limited
  (per-IP 5/10 min plus a global backstop of 30/10 min) → `429` +
  `Retry-After`.

### Login server action `signInAction`

- **Location:** `src/app/(admin)/admin/login/actions.ts` (to be re-homed to
  the staff login folder — see `docs/TASKS.md` NEEDS-FRONTEND).
- **Input (Zod):** `email` (trim, email), `password` (1–200 chars).
- **Protection:** the middleware enforces the gate cookie (403) and the rate
  limits (429) on every `POST` to the staff login path before the action
  executes, covering the server-action POST and a no-JS POST alike. When the
  action is re-homed, it should also check the limiter itself
  (defence in depth for non-path-based action dispatch).
- **States:** `VALIDATION` (bad input), `AUTH_FAILED` (one generic message
  for every failure mode — no account enumeration), success redirects to
  `/admin/dashboard`.

### Staff auth actions (`src/server/auth-actions.ts`, Phase 3.13b)

`'use server'` module using the actual server client
`createSupabaseServerClient()` from `@/lib/supabase-server` (async — every
call is awaited) and the guard helpers from `@/server/auth`.

> **Rate limiting:** temporarily removed from all three actions (the former
> imports pointed at modules that never existed in this repo). A shared
> limiter must be restored before production — tracked in `docs/TASKS.md`.

> **Login policy (2026-12-17):** admin auth is password-only. `requireStaff()`
> checks a valid Supabase session mapped to an ACTIVE `admin_users` row and no
> longer enforces AAL2/TOTP (owner decision — see `docs/DECISIONS.md`).

#### `signIn(email: string, password: string)`

- **Result:** `{ success: true; redirectTo: string } | { success: false; error: string }`.
- Zod: `email` trim/email/max 254, `password` 1–200 chars.
- Calls `signInWithPassword`, then verifies the user maps to an ACTIVE
  `admin_users` row (otherwise signs out and returns the generic error).
  Always returns `redirectTo: '/admin/dashboard'` — password-only policy, no
  TOTP redirect (see `docs/DECISIONS.md`, 2026-12-17).
- Invalid input or bad credentials → one generic `{ success: false, error }`.

#### `verifyTotp(factorId: string, otp: string)`

- **Result:** `{ success: true }`; failures **throw** an `Error` with fixed,
  safe copy (consumed by `totp-form.tsx` — see `docs/TASKS.md` open item about
  Next.js redacting thrown action messages in production).
- `requireStaffSession()` first — a signed-in Supabase user mapped to an
  ACTIVE `admin_users` row (the TOTP step runs while the session is still
  AAL1; the guard itself requires no elevated session). Then the AAL check
  (`mfa.getAuthenticatorAssuranceLevel()` must be current `aal1` / next `aal2`;
  an already-AAL2 session returns `{ success: true }`), then
  `mfa.challenge({ factorId })` → `mfa.verify({ factorId, challengeId, code })`.
  auth-js has no `challengeType` parameter (the factor type is resolved from
  `factorId`) and names the OTP field `code`.
- Not called by the current login flow (password-only policy); retained for a
  future TOTP re-enable via a desktop authenticator.
- The verified AAL2 session is written into the httpOnly Supabase cookies.

#### `sendPasswordResetEmail(email: string)`

- **Result:** `{ success: true; message: string } | { success: false; error: string }`.
- Zod-validates email format (trim, lowercase, email, max 254), then calls
  `resetPasswordForEmail(email, { redirectTo })` with
  `redirectTo = <NEXT_PUBLIC_APP_URL ?? NEXT_PUBLIC_SITE_URL ?? http://localhost:3000>/reset-password`.
  `NEXT_PUBLIC_APP_URL` is optional in `src/lib/env.ts`. The target origin
  must be in Supabase Auth → URL Configuration.
- **Non-enumeration:** every valid email returns the same generic success
  message whatever Supabase answers (unknown account, rate limit, delivery
  failure). Invalid format returns `{ success: false, error }`.

#### `signOut()`

- Clears the Supabase session through `createSupabaseServerClient()` and
  redirects to `/admin/login`. Used as `<form action={signOut}>` in
  `src/components/admin/admin-top-header.tsx`.
- **Frontend dependency:** the `/reset-password` password-update action is
  still missing (see `docs/TASKS.md`).

### Middleware routing rules (`src/lib/supabase/middleware.ts`)

1. `GET|POST /admin/login` → **404**. (The trailing-slash form 308-redirects
   to `/admin/login` first, then 404s.) The old URL is decommissioned, never
   redirected.
2. Requests to `<STAFF_LOGIN_PATH>`: the middleware computes the client IP,
   stamps it into `x-staff-client-ip` (overwriting client values), verifies
   the gate cookie on POST (403) and applies the per-IP + global rate limits
   (429). Path comparison is normalised (trailing slashes).
3. Any `/admin` or `/admin/*` request without a Supabase session whose
   `app_metadata.role` is in the staff allow-list (`ADMIN`, `owner`,
   `manager`, `accounts`, `sales`) → **redirect to `STAFF_LOGIN_PATH`**.
4. All other requests → session refresh only.

### Environment variables

| Name | Purpose | Default |
|---|---|---|
| `STAFF_LOGIN_PATH` | Hidden path that replaces `/admin/login`; must be a lowercase path not under `/admin` | `/staff-access` |
| `STAFF_GATE_PIN` | Pre-login PIN (server-only, 6–64 chars); also the HMAC key for the gate token | unset → gate returns 503 (fail closed) |

Validation lives in `src/lib/env.ts`; the runtime readers use
`staffLoginPath()` in `src/server/security/staff-gate.ts` (middleware cannot
import `env.ts`). Both enforce the same rules.

### Rate-limit implementation

`src/server/security/rate-limit.ts` — in-memory sliding-window limiter
(`checkRateLimit(key, { limit, windowMs })` → `{ allowed, remaining,
retryAfterSeconds }`, `resetRateLimit(key)` for ops overrides) plus
`getClientIp(request)`. Store is bounded (`MAX_BUCKETS = 10 000` with lazy
eviction) and shared per process via `globalThis`. Unit tests:
`src/server/security/security.test.ts`.

**Client-IP trust model and residual risk:** `getClientIp` prefers
`request.ip` (populated only on hosts that support it), then strictly
validated `x-real-ip` / first valid `x-forwarded-for` entry (real IPv4
octets or IPv6-shaped values; arbitrary hex strings are rejected), then
`'unknown'` (shared dev bucket). On hosts whose proxies overwrite the
forwarding headers (Vercel does), per-IP keys cannot be spoofed; on hosts
that pass client-supplied headers through, per-IP keys can be diluted by
spoofing — **that residual is bounded by the global caps above**, which an
attacker cannot key around. Self-hosted deployments should place a trusted
proxy in front that overwrites the forwarding headers.

**Known limitation (escalated):** in-memory state is per process/isolate. On
multi-instance hosts the per-IP and global ceilings multiply by the live
instance count and state resets on cold start. A shared store
(Upstash/Redis) or platform-level rate limiting (Vercel WAF) is required
before launch at scale — see `docs/TASKS.md`.

**Shared (Upstash) layer — keys are scoped per form (fixed 2026-12-07).**
`enforceRateLimit(key, limit, window)` in `src/lib/rate-limit.ts` is generic:
the caller owns the identifier, and the limiter adds the `rate-limit` prefix,
so the Redis key is `rate-limit:<identifier>`. The contact, booking and
sell/trade-in actions used to pass the bare client IP and therefore shared one
anonymous bucket: three contact enquiries were enough to exhaust the
sell form's 3-per-hour limit and reject a visitor who had never used it (the
P0 in the QA report). `scopedRateLimitKey(scope, clientKey)` in
`src/server/security/rate-limit.ts` now builds `<scope>:<clientKey>` from the
closed `PUBLIC_FORM_SCOPES` list (`contact`, `booking`, `request`, `sell`,
`reserve`, `track`), and every public action uses it. The in-memory keys were
already namespaced per form, so only the shared layer changed. Keep the scope
list closed: a free-form scope string would let a new form silently join an
existing bucket.

---

## Lead capture (Phase 4a)

Server Actions only — no new routes (AGENTS.md Section 8). Every action accepts
either a plain object or `FormData` (`toActionInput` in
`src/server/action-contract.ts`), validates the whole payload with Zod before
touching the database, and returns the shared typed result:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string; fieldErrors?: Record<string, string[]> } };

type ActionErrorCode =
  | 'VALIDATION' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'RATE_LIMITED'
  | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL';
```

`message` is always safe to render. Database and internal error text is never
returned, and failures are not logged because the error object can carry the
submitted personal data (AGENTS.md Section 8).

All public input schemas are `.strict()`: a payload carrying a key the schema
does not model is rejected with `VALIDATION` and a message naming it, rather than
succeeding while the field is silently dropped. This matters today because the
existing forms submit fields that have no columns yet (the sell form's
`expected_price`, `photos`, `condition`, …). `toActionInput` strips Next.js's
`$ACTION_*` FormData bookkeeping fields, so a progressively-enhanced
`<form action={serverAction}>` still validates.

### Public actions

| Action | File | Table | Rate limit |
|---|---|---|---|
| `submitEnquiry(input)` | `src/features/contact/actions.ts` | `enquiries` | 5 / 10 min / IP + 200 / 10 min global |
| `submitSellSubmission(input)` | `src/features/trade-in/actions.ts` | `sell_submissions` | 5 / 10 min / IP + 200 / 10 min global |
| `submitBooking(input)` | `src/features/booking/actions.ts` | `bookings` (status `PENDING`), `customers` | 5 / 10 min / IP + 200 / 10 min global |
| `createReservation(input)` | `src/features/admin/actions.ts` | `customers`, `deals`, `payments` | 5 / 10 min / IP + 200 / 10 min global + 5 / h shared |
| `createVehicleRequest(input)` | `src/features/request/actions.ts` | `customers`, `vehicle_requests` | 5 / 10 min / IP + 200 / 10 min global + 5 / h shared |
| `lookupTrackerSession(input)` | `src/features/tracking/actions.ts` | read: `deals`, `bookings` | 3 / 15 min / IP + 50 / 24 h / IP + 200 / h global + 3 / 5 min shared |
| `verifyTrackerSession(input)` | `src/features/tracking/actions.ts` | read: `deals`, `bookings`, `customers`, `payments`, `vehicles` | 10 / 5 min / IP + 500 / h global + 10 / 5 min shared |

Schemas: `src/features/{contact,trade-in,booking}/schemas.ts`. Those three
require `consent === true` at the boundary (DESIGN.md Section 4, Kenya DPA
2019) and normalise Kenyan phone numbers to `+254…` / `0…` before storage.

### Contact form email notification (`src/server/email/brevo.ts`)

After `submitEnquiry` persists the `enquiries` row, it calls `sendContactEmail`
(`src/server/email/brevo.ts`, backed by pure helpers in
`src/server/email/brevo-payload.ts`) inside a defensive `try/catch`:

- **Transport:** native `fetch` `POST https://api.brevo.com/v3/smtp/email` with
  a 5-second `AbortController` timeout (zero external SDK dependency).
- **Config:** reads `BREVO_API_KEY` and optional `EMAIL_FROM` via `@/lib/env`
  (never `process.env` directly), sending to `siteConfig.email`
  (`khanstradingltd@gmail.com`). Skips gracefully when `BREVO_API_KEY` is unset.
- **Safety:** HTML-escapes all interpolated user fields, strips newlines from
  header/subject values, logs no personal data or raw errors, and never blocks or
  fails the enquiry response if Brevo is unconfigured or unavailable.

`createReservation(input)` (`createReservationSchema` in
`src/features/admin/schemas.ts`) is the public reserve flow (DESIGN.md Screen
6). It takes the public `vehicleSlug` (looked up with
`prisma.vehicle.findUnique({ where: { slug } })`) and requires
`consent === true`; a vehicle that is missing or not `AVAILABLE` is rejected.
It reuses a live customer matched case-insensitively by email (or creates one
with source `WEBSITE`), then creates one `deals` row (`LOCAL_STOCK`,
`VEHICLE_RESERVED`, reference `RES-XXXXXX`) and, when `depositAmount > 0`, one
`payments` row. The whole write is a single transaction; money is passed to
`numeric(14,2)` as canonical 2dp strings, and a deposit above the vehicle price
is rejected. The availability check is an atomic conditional update of the
vehicle's `AVAILABLE` status inside the transaction; concurrent attempts
cannot both reserve the same row. The action records consent time in
`deals.consentGivenAt`. A partial, case-insensitive unique index on non-null
emails for live customers is the concurrency backstop; on a uniqueness race,
the transaction retries and matches the winning row. **Still required before
the form ships:** Turnstile. `viewingDate` is validated but not persisted:
`deals` has no viewing-date column and no `bookings` row is created. The
functional email index is enforced by SQL and is not represented as a Prisma
`@@unique`.

### `createVehicleRequest(input)` — `src/features/request/actions.ts`

Public vehicle-sourcing intake (DESIGN.md Screen 6D) -> one `vehicle_requests`
row linked to a customer.

- **Input** (`createVehicleRequestSchema`, `src/features/request/schemas.ts`,
  `.strict()`), accepting a plain object or `FormData`:
  `make` (required), `model`, `yearFrom`, `yearTo`, `bodyType`, `fuelType`,
  `transmission`, `colour`, `budgetMin`, `budgetMax`, `assetFinance`,
  `mustHaves`, `importOk`, `timeline`, `notes`, `name` (required), `phone`
  (required, Kenyan shape, normalised), `email` (optional), `contactMethod`
  (`whatsapp` default | `call` | `email`), `consent` (must be `true`),
  `turnstileToken` (optional at the type level; required at runtime when
  `TURNSTILE_SECRET_KEY` is set).
- **Form field mapping** the frontend needs. The shipped form's control names do
  not all match the contract, so they must be mapped before submitting:
  `request-make` -> `make`, `request-model` -> `model`,
  `request-year-min` -> `yearFrom`, `request-year-max` -> `yearTo`,
  `request-body` -> `bodyType`, `request-powertrain` -> `fuelType`,
  `request-transmission` -> `transmission`, `request-budget-min` -> `budgetMin`,
  `request-budget-max` -> `budgetMax`, `asset_finance` -> `assetFinance`,
  `must_haves` -> `mustHaves`, `import_ok` -> `importOk`,
  `contact_method` -> `contactMethod`. `colour`, `timeline`, `name`, `phone`,
  `email` and `consent` already match. Budgets accept `3,500,000` style input;
  a year option whose value is a label (`2018 (Max 8-Year Kenyan Import Law)`)
  is reduced to its leading year. Cross-field rules: `yearTo >= yearFrom`,
  `budgetMax >= budgetMin`.
- **Write:** one transaction. The customer is matched on the normalised phone or
  the email (case-insensitive, oldest live row wins) or created with source
  `WEBSITE`; then one `vehicle_requests` row with status `NEW`. Budgets are
  `Decimal(14,2)`. A case-insensitive email uniqueness race retries once and
  re-reads the live customer.
- **Result:** `ActionResult<{ id }>`.
- **Guards:** public, so the two-layer rate limit plus Turnstile
  (`verifyCaptcha`) are the only gates, and the shared Upstash key is scoped to
  `request` so a contact or sell submission cannot block it.
- **Not in this contract:** consent is validated but has no column to persist
  (same gap as the other public forms), no human-readable reference number is
  issued yet (the confirmation state needs one; numbering is an owner
  decision), and `customers.phone` remains non-unique, so concurrent
  submissions matched only by phone may still create duplicate customer rows.

### `lookupTrackerSession(input)` — `src/features/tracking/actions.ts`

Public purchase-tracker lookup (DESIGN.md Screen 6A). Resolves a reference alone
to a purchase `Deal` (`RES-XXXXXX`) or a `Booking` (`BKG-XXXXXX`), and on a
match issues a short-lived signed session for the detail screen (Screen 6B).

- **Input** (`lookupTrackerSchema`): `reference` (3–64 chars,
  `[A-Za-z0-9][A-Za-z0-9\-_/]*`, trimmed and upper-cased). The registered-phone
  second factor was removed on 2026-12-10 by owner decision. The schema is not
  `.strict()` during the frontend rollout: the current TrackForm still posts a
  legacy `phone` key, which Zod strips and the action never reads. Re-tighten
  once `track-form.tsx` sends `reference` only.
- **Lookup** (`resolveTrackerReference`, `src/features/tracking/queries.ts`):
  `deals` first by `reference` case-insensitively with `deletedAt: null`, then
  `bookings` by exact `reference`. The discriminator (`type: 'deal' | 'booking'`)
  is added in code because Prisma cannot return a literal from `select`.
  `Deal.reference` and `Booking.reference` are nullable and unique.
- **Result:** `ActionResult<{ token, dealId, entityId, type, reference,
  expiresAt }>`. `dealId` is kept as an alias of `entityId` for the existing
  success CTA and `/track/[id]` URL; `type` is the discriminator. The token is
  `base64url(JSON payload).base64url(HMAC-SHA256)` over
  `{ id, type, reference, exp }`, TTL 30 minutes, signed with
  `TRACKER_SESSION_SECRET` by `src/server/tracking/session.ts`.
  `verifyTrackerSession(input)` (below) is the action the detail screen calls
  with this token. The payload accepts the legacy `{ dealId, reference, exp }`
  shape, so an already-open tracker session survives the deploy.
- **Fail closed:** with no `TRACKER_SESSION_SECRET` in production the action
  returns `INTERNAL` ("temporarily unavailable") instead of issuing an
  unsigned session. Development uses an ephemeral per-process key so the flow
  is testable without provisioning a secret.
- **No enumeration:** an unknown reference, a rate limit and a failed shared
  backstop all return the same `NOT_FOUND` / "We could not find a purchase with
  that reference." (one constant object), so the endpoint cannot be used to
  discover which references exist.
- **Rate limits (tightened 2026-12-10, compensating for the removed phone
  factor):** 3 / 15 min per IP in memory, 50 / 24 h per IP in memory, 200 / hour
  global in memory, and 3 / 5 min per IP on the shared Upstash store (the
  `RateLimitWindow` union has no longer window, so the shared layer is the
  tighter short-term gate). The scope is `track`.
- **Logging:** production logs nothing. In development only,
  `console.log("[Track Lookup] ref=<reference> found=<boolean>")` records the
  normalised reference and whether it matched — never a phone number (the
  action no longer collects one).
- **Not in this contract:** the one-time-code (OTP) step in DESIGN.md. The
  verified detail read is `verifyTrackerSession` (below); the `/track` form is
  already wired to this action.

### `verifyTrackerSession(input)` — `src/features/tracking/actions.ts`

Public tracker detail read (DESIGN.md Screen 6B). The input is the signed token
issued by `lookupTrackerSession`, and it is the only authorisation this action
accepts.

- **Input** (`verifyTrackerSessionSchema`, `.strict()`): `token` (1–4096
  characters, trimmed). No record id, reference or phone is accepted; the record
  is taken from the signed payload.
- **Verification:** `src/server/tracking/session.ts` checks the HMAC-SHA256
  signature, the payload shape and `exp` (30-minute TTL) server-side. The
  browser's clock is never trusted.
- **Read:** branches on `payload.type`.
  - `deal`: one `deals` row by `id = payload.id` with `deletedAt: null`, joined
    to `customers.name`, the vehicle's public display fields and its live
    `payments`.
  - `booking`: one `bookings` row by `id = payload.id`, joined to the vehicle's
    public display fields. `tracker-session` projections are described below.
  Soft-deleted deals and payments are excluded even if the token is still
  valid.
- **Result:** `ActionResult<TrackerDetail>` (`src/features/tracking/schemas.ts`):

  ```ts
  {
    type: 'deal' | 'booking';           // discriminator, added in code
    deal: {
      reference: string;
      type: DealType;
      stage: DealStage;
      createdAt: string;
      updatedAt: string;
      agreedPrice: string | null; // fixed 2dp decimal string
      depositPaid: string;
      balanceDue: string;
    };
    booking?: {                   // present only when type === 'booking'
      reference: string;
      status: BookingStatus;
      scheduledFor: string;       // ISO 8601 appointment date/time
    };
    customer: { name: string };
    vehicle: {
      slug: string;
      make: string;
      model: string;
      trim: string | null;
      year: number;
      price: string | null;
      coverImage: string | null;
      mileage: number | null;
      fuelType: FuelType;
      transmission: Transmission;
    };
    payments: Array<{
      amount: string;
      method: string;
      reference: string | null;
      status: PaymentStatus;
      date: string; // approvedAt ?? createdAt, ISO 8601
    }>;
  }
  ```

  Money is a fixed 2dp string because `Prisma.Decimal` is not serialisable
  across the server-action boundary. `Deal` has no `status` column; `stage` is
  the pipeline status. `Deal.reference` and `Booking.reference` fall back to the
  reference inside the signed token when the column is null.
  **Interim booking projection:** a booking has no deal pipeline, so `deal` is a
  backward-compatible projection (`type: 'LOCAL_STOCK'`, stage mapped from
  `BookingStatus`, zero money totals) and `payments` is empty. `type` and
  `booking` are the authoritative fields; the frontend handoff in
  `docs/TASKS.md` moves the detail components onto them.
- **Privacy:** only `customers.name` (or the booking's `customerName` snapshot)
  is returned. Email, phone, KRA PIN, payment proofs/notes, internal deal notes
  and staff identifiers are excluded. Vehicle fields are the public listing
  fields.
- **Errors:** an invalid signature, a malformed token, an expired token and a
  record that no longer exists all return `UNAUTHORIZED` / "Session expired or
  invalid.", so the endpoint does not reveal which ids exist. With no
  `TRACKER_SESSION_SECRET` in production it returns `INTERNAL` ("temporarily
  unavailable") instead of accepting a token it cannot verify
  (`isTrackerSessionConfigured()`).
- **Rate limits:** 10 / 5 min per IP on the shared store (scope
  `rate-limit:track_verify:<ip>`), 10 / 5 min per IP in memory, plus a 500 /
  hour global cap. The scope is separate from `track`, so refreshing the
  detail page never consumes the lookup budget.
- **RLS:** no policy is added. `deals`, `customers` and `payments` stay
  default-deny for `anon` and `authenticated`; authorisation is the verified
  token plus the `id` filter, and every application query runs through Prisma
  as the database owner. A permissive read policy for this screen would expose
  every deal to anyone holding the public API key.
- **Not in this contract:** the one-time-code step in DESIGN.md, document
  uploads, issued-document downloads, the updates feed, financing and
  notification preferences.

Record ids (`vehicleId` and the admin status-update ids) are validated by
`recordId()` in `src/server/validation.ts` — a bounded safe-character-set check,
**not** a cuid. `Vehicle.id` is `@default(cuid())`, but that default only applies
to rows the app creates; the catalogue rows currently in the database use ids
such as `veh_001` (verified by query), so a cuid validator rejected every
existing vehicle and made bookings impossible. The foreign-key existence check
does the real work.

The global rate cap is deliberately generous (200 / 10 min). A tight shared
bucket is itself a denial-of-service against the only conversion path: a handful
of IPs could exhaust it and block every genuine visitor. Sustained abuse at this
level should alert an operator rather than reject real customers.

`submitEnquiry` and `submitBooking` verify the referenced vehicle exists before
the write, so a stale link returns `VALIDATION` (or `CONFLICT` when the vehicle
is `SOLD`) instead of a foreign-key exception.

`submitBooking` also resolves the canonical customer inside the same
`prisma.$transaction` as the booking: a live customer is matched by
case-insensitive email first, then by phone in either accepted Kenyan format
(`0712…` / `+254712…`); if neither matches, one is created with source
`WEBSITE`. The booking is written with `customerId` plus the submitted
`customerName` / `customerEmail` / `customerPhone` snapshot, so deleting the
customer (`ON DELETE SET NULL`) never erases the booking. **Email/phone
matching is deprecated for reads:** use the `bookings.customer` relation (fall
back to the snapshot only when `customer` is null). `bookings.customerId` is
nullable for legacy rows; `prisma/backfill-booking-customerIds.ts` is the
idempotent one-off backfill (dry-run supported, no personal data logged).

`submitBooking` also issues the public tracker reference (2026-12-10):
`BKG-` plus 6 upper-case hex characters, written to the new unique
`bookings.reference` column in the same transaction. The action returns
`ActionResult<{ id, reference, entityId }>` where `id` is a documented alias of
`reference` (the current success screens render `result.data.id` and label it
"Reference"), `reference` is the tracker identifier, and `entityId` is the real
`bookings.id`. Legacy rows are backfilled by
`prisma/backfill-booking-reference.ts` (dry-run supported, counts only, no
reference or personal data logged). The detail screen handoff for booking
status vs deal stage is tracked in `docs/TASKS.md`.

### Admin actions (role-checked at the data layer)

| Action | File | Guard |
|---|---|---|
| `updateEnquiryStatus(id, status)` | `src/features/contact/actions.ts` | `checkStaff()` |
| `updateSellSubmissionStatus(id, status)` | `src/features/trade-in/actions.ts` | `checkStaff()` |
| `updateBookingStatus(id, status)` | `src/features/booking/actions.ts` | `checkStaff()` |
| `createVehicle(input)` | `src/features/admin/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `updateVehicle(input)` | `src/features/admin/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `deleteVehicle(input)` | `src/features/admin/actions.ts` | `checkStaff(['ADMIN', 'owner', 'manager'])` |
| `createShipment(input)` | `src/features/admin/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `createCostingItem(input)` | `src/features/admin/actions.ts` | `checkStaff(FINANCE_ROLES)` |
| `approvePayment(input)` | `src/features/admin/actions.ts` | `checkStaff(FINANCE_ROLES)` |
| `saveSettings(input)` | `src/features/admin/actions.ts` | `checkStaff(SETTINGS_ROLES)` |
| `createCustomer(input)` | `src/features/customers/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `updateCustomer(id, input)` | `src/features/customers/actions.ts` | `checkStaff(STAFF_ROLES)` |

`createVehicle` validates with `createVehicleSchema` (`src/features/admin/schemas.ts`), generates a unique URL slug (`YYYY-make-model`, numeric suffix on collision), writes `price` as a 2dp value into `numeric(14,2)`, and returns `{ ok: true, data: { id, slug } }`. A duplicate VIN returns `CONFLICT`; no Prisma error text is returned. On success it revalidates `/staff/inventory`, `/vehicles`, `/vehicles/<slug>` and `/`, so a newly created (or newly featured) vehicle appears on the public site immediately; `updateVehicle` performs the same invalidation.

`updateVehicle` validates all fields with `updateVehicleSchema` (`src/features/admin/schemas.ts`, `.strict()`, accepting `images` as a URL array or comma/newline-separated string), guards `checkStaff(STAFF_ROLES)`, updates the matching `vehicles` row while preserving its existing `slug`, revalidates inventory/vehicle routes, and returns `{ ok: true, data: AdminVehicleDetail }`. Missing rows return `NOT_FOUND`; duplicate VIN returns `CONFLICT`.

`getVehicleById(id)` (`src/features/admin/queries.ts`) guards `checkStaff(STAFF_ROLES)`, validates `id` via `recordId()`, reads all 25 real `Vehicle` columns (`vehicles` has no `deletedAt` column in `prisma/schema.prisma`), serializes `price` as a 2dp string (or `null`) and timestamps as ISO strings, and returns `AdminVehicleDetail | null`.

`deleteVehicle` validates `{ id }` with `deleteVehicleSchema` (`src/features/admin/schemas.ts`, `.strict()`, `recordId()`), guards `checkStaff(['ADMIN', 'owner', 'manager'])` (sales and accounts cannot delete vehicles), checks `deals`, `bookings`, `costing_items`, and `shipments` counts (returning `CONFLICT` if any linked row exists), performs a hard delete on `vehicles` (no `deletedAt` column exists), catches `P2025` (`NOT_FOUND`) and `P2003` (`CONFLICT`), revalidates `/staff/inventory`, `/vehicles`, `/vehicles/[slug]`, and `/`, and returns `{ ok: true, data: { id } }`.

`createShipment` validates with `createShipmentSchema` (`src/features/admin/schemas.ts`): `vehicleId` is required, `status` defaults to `pending`, and `origin`, `destination`, `vessel`, `eta` and `note` are optional. It returns `{ ok: true, data: { id } }`. A missing vehicle (Prisma `P2003`) returns `VALIDATION` with a `vehicleId` field error; every other failure returns the generic `INTERNAL` message.

`createCostingItem` validates with `createCostingItemSchema` (`src/features/admin/schemas.ts`): a vehicle id, one of the five categories (`purchase`, `shipping`, `duty`, `clearing`, `prep`), a description, a 2dp amount and a `paid` flag. It returns `{ ok: true, data: { id } }`; a missing vehicle (Prisma `P2003`) returns `VALIDATION` with a `vehicleId` field error. The guard is `FINANCE_ROLES`, so `sales` can neither read nor write costing data (DESIGN.md Section 7.4).

`approvePayment` validates with `approvePaymentSchema` (`src/features/admin/schemas.ts`): `{ paymentId }`, where `paymentId` is an opaque record id (`recordId`, the same convention as the other admin actions). It performs one conditional update — `id`, `deletedAt: null` and `status: PENDING_VERIFICATION` — setting `status: CONFIRMED` and `approvedAt`, so two concurrent approvals cannot both transition the row. An already-confirmed row returns `{ ok: true, data: { id } }` (idempotent); a missing or soft-deleted row returns `NOT_FOUND`; `FAILED` / `REFUNDED` rows return `CONFLICT`. Status values follow DESIGN.md Section 7 (`PENDING_VERIFICATION`, `CONFIRMED`, `FAILED`, `REFUNDED`) and live in the `PaymentStatus` enum added by `20261205103156_add_payment_status.sql`. The guard is `FINANCE_ROLES`, so `sales` cannot approve payments. `approvedAt` records when; the audit-log table required by AGENTS.md Section 8 (who, before and after) is still open. `getPayments` now also returns `status` on each `AdminPaymentRow`.

`saveSettings` validates with `saveSettingsSchema` (`src/features/admin/schemas.ts`): business contact fields, `currency` (3-letter code, default `KES`), `timezone` (validated IANA zone, default `Africa/Nairobi`), `dateFormat` (one of `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`) and three notification booleans defaulting to `true`. Contact values may stay as bracketed placeholders until the owner supplies real details (AGENTS.md Section 2); the format checks accept a placeholder token. It upserts the single `settings` row at the seeded fixed id and returns `{ ok: true, data: { id } }`. The guard is `SETTINGS_ROLES` (`ADMIN`, `owner`, `manager`; DESIGN.md Section 7.4) — `accounts` and `sales` cannot change business configuration. Unknown fields are rejected by the strict schema.

`createCustomer` and `updateCustomer` validate with `createCustomerSchema` / `updateCustomerSchema` (`src/features/customers/schemas.ts`): a 2–120 character name, a phone normalised to the Kenyan format (`+254`/`0` then `7` or `1` plus 8 digits, with spaces, dashes and parentheses stripped), an optional lowercased email, an optional KRA PIN (`A########Z`), the `CUSTOMER_SOURCES` enum, `vip`, and bounded `notificationPrefs` / `tags` arrays. Both schemas are strict. `updateCustomer` is the create schema `.partial()` with a refine rejecting an empty payload, so only supplied fields change; optional fields cannot be cleared yet because there is no `null` sentinel in the contract. Both return `{ ok: true, data: { id } }`; an unknown id returns `NOT_FOUND`. The guard is `STAFF_ROLES`, and no personal data or Prisma error text is returned. The update `where` clause matches on `id` only, so a soft-deleted customer can still be edited; excluding `deletedAt` rows needs a follow-up contract change.

### Admin read queries

`listEnquiries(params)`, `getEnquiryStatusCounts()` (`src/features/contact/queries.ts`);
`listSellSubmissions(params)`, `getSellStatusCounts()` (`src/features/trade-in/queries.ts`);
`listBookings(params)`, `getBookingCalendar(from, to)` (`src/features/booking/queries.ts`);
`getAllBookings(page = 1, limit = 20)`, `getTodayViewings()` (`src/features/admin/queries.ts`)
and `getViewingsAgenda(startDate, endDate)` (`src/features/viewings/queries.ts`)
read the direct `bookings.customer` relation (`id`, `name`, `phone`, `email`)
and prefer `customer.name` over the booking snapshot when it is present;
`getAllBookings` also returns `vehicle.slug`. `AdminBookingRow` keeps the flat
`customerName` / `customerEmail` / `customerPhone` columns as the submission
snapshot for existing consumers — the addition is non-breaking.
`getSettings()` (`src/features/admin/queries.ts`) returns the single settings
row (or `null`) and requires finance staff, matching the settings screen guard.
Each calls `checkStaff()` itself (AGENTS.md Section 8: middleware is never the
only gate) and returns ISO-8601 strings rather than `Date` objects.

`getReservations(page = 1, limit = 20)` (`src/features/admin/queries.ts`) — live
reservation holds for Admin Screen E. There is no `reservations` table and no
`enquiry.reservationId` foreign key in `prisma/schema.prisma`: the public
`createReservation` flow writes a `deals` row at `VEHICLE_RESERVED`, so that
deal is the reservation record. The query reads `prisma.deal` where
`stage = 'VEHICLE_RESERVED'` and `deletedAt IS NULL`, newest first, with the
`customer` (name, email, phone) and `vehicle` (id, slug, year, make, model,
trim) relations plus the live `payments` statuses. It returns
`{ items, total, page, limit }` with amounts serialized as numbers
(`agreedPrice`, `depositPaid`, `balanceDue`) and `createdAt` as an ISO string.
`depositStatus` is derived, not assumed from `depositPaid > 0`, in this
precedence: `none` (no deposit), `confirmed` (an approved payment exists),
`pending_verification` (no approval yet, but a live payment awaits it) or
`recorded` (depositPaid is set with no approved or pending payment row — a
staff-entered deposit, or only failed/refunded rows). The query is guarded by
`checkStaff(STAFF_ROLES)` and clamps `limit` to 1–100 (default 20); a refused
caller or a database failure returns the honest empty page. Deals that move
past `VEHICLE_RESERVED` leave this list and continue in the Deals pipeline.

### Central guard

`src/server/auth/guards.ts` exports `Role`, `STAFF_ROLES`, `FINANCE_ROLES`,
`requireAuth()`, `requireRole(roles)` (throws, for pages) and `checkStaff(roles)`
(returns a typed result, for queries and actions). **Roles are read from
`app_metadata`, never `user_metadata`** — `user_metadata` is writable by the
signed-in user, so trusting it would allow self-promotion to `owner`.

### Not implemented yet (tracked in `docs/TASKS.md`)

The Turnstile **widget** on the three public forms (the server-side
verification landed in Phase 5a, below), the upload UI, and the schema gaps
that prevent some form fields from being stored.

---

## Phase 5a — bot protection, storage and uploads

### Cloudflare Turnstile on the public forms

`src/server/security/turnstile.ts` (pure verification) and
`src/server/security/turnstile-guard.ts` (environment-aware gate).

- Every public write action (`submitEnquiry`, `submitSellSubmission`,
  `submitBooking`) calls `verifyCaptcha(token, ip)` after its rate limits and
  **before** any database work.
- **Input contract:** an optional `turnstileToken` key on each input schema
  (`src/features/contact/schemas.ts`, `src/features/trade-in/schemas.ts`,
  `src/features/booking/schemas.ts`). The widget renders its own field named
  `cf-turnstile-response`; map it explicitly to `turnstileToken` — the
  schemas are `.strict()` and reject the raw widget field name.
- **Configuration:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and
  `TURNSTILE_SECRET_KEY`, both optional in `src/lib/env.ts`:
  - **no keys at all** → one `[turnstile][SECURITY]` warning per process and
    verification is **skipped**, so development and CI keep working (owner
    instruction for Phase 5a; the missing key is a tracked release blocker);
  - **site key set, secret missing** → every protected form **fails closed**
    with `INTERNAL`. A rendered widget the server cannot verify must never
    report success;
  - **secret set** → missing or rejected token returns `VALIDATION` with
    `fieldErrors.turnstileToken`; Cloudflare unreachable / non-2xx / timeout
    returns `INTERNAL` (fail closed: the control is never bypassed during an
    outage).
- **Verification call:** `POST https://challenges.cloudflare.com/turnstile/v0/siteverify`,
  5-second timeout, `remoteip` sent only when it is a plausible IP.
- **Secret handling:** server-only, read exclusively inside `src/server/**`,
  never in a `NEXT_PUBLIC_` variable, never logged.

**Deployment order:** do not set `TURNSTILE_SECRET_KEY` in an environment
until the widget is rendered on all three forms (Phase 5b), or every public
form submission will be rejected.

### `uploadPhoto(input)` — `src/features/documents/actions.ts`

Staff-only upload entry point for files this repository owns.

- **Input:** `FormData` with `file` + `purpose`, or `{ file: File; purpose }`.
- **`purpose` is required:** `vehicle_photo` (public `vehicle-photos` bucket)
  or `client_document` (private `client-documents` bucket). It is not
  defaulted, because defaulting to the public bucket would publish whatever
  the caller forgot to label.
- **Validation before a byte is stored** (`src/server/storage/file-validation.ts`):
  non-empty, ≤ 8 MB, signature sniffed from magic bytes (JPEG / PNG / WebP,
  plus PDF for client documents only), and the browser-supplied MIME type must
  neither contradict the signature nor sit outside the allow-list. An SVG or
  HTML file renamed to `.png` is rejected.
- **Object naming:** generated server-side
  (`vehicles|client-documents/YYYY/MM/<uuid>.<ext>`); the uploader's filename
  is never used.
- **Result:** `ActionResult<{ bucket, path, kind, url }>`. `url` is the
  permanent public URL for vehicle photography and a **5-minute signed URL**
  for client documents (`null` if signing failed after a successful upload —
  request a fresh one rather than re-uploading).
- **Guards:** `checkStaff(STAFF_ROLES)` on every call plus a per-user limit of
  30 uploads / minute. The service-role Storage client is confined to
  `src/server/storage/photo-uploads.ts` (AGENTS.md Section 8).
- **Not wired to UI yet** — Phase 5b adds the file input and progress state.

**Known transport limit (open HIGH, `docs/TASKS.md`):** Next 14's default
server-action body limit is **1 MB**. Files between 1 MB and the 8 MB business
limit are rejected by the framework before this action runs, so the visitor
gets the framework error rather than `Choose a file smaller than 8 MB.` The fix
is `experimental.serverActions.bodySizeLimit` in `next.config.mjs` (shared
file — needs a handoff/approval) or an `/api/uploads` route handler, which
AGENTS.md Section 8 already designates for uploads.

### `deletePhoto(input)` — `src/features/documents/actions.ts`

Staff-only removal of a file stored by `uploadPhoto`, so a document
accidentally published to the public bucket is not permanent.

- **Input:** `{ path, purpose }` (or `FormData` with the same field names).
- **`path` is matched against the exact generator shape**
  (`vehicles|client-documents/YYYY/MM/<uuid>.<ext>`) and must sit under the
  prefix for the given `purpose`, so the action cannot delete arbitrary
  objects in the bucket or cross buckets.
- **Result:** `ActionResult<{ path }>`. Idempotent — a missing object succeeds.
- **Gap:** there is still no audit trail; no `audit_log` table exists yet
  (`docs/TASKS.md`, open HIGH).

### Vehicle lookup accepts a slug or a primary key

`submitBooking` and `submitEnquiry` resolve `vehicleId` with
`findFirst({ where: { OR: [{ id }, { slug }] } })` and write the resolved
primary key. `/vehicles/[id]/book` and the vehicle detail page carry the route
**slug** (`toyota-land-cruiser-300-2023`), while the foreign key stores
`veh_001`-style ids; before Phase 5a every booking and every vehicle-linked
enquiry failed with "That vehicle is no longer listed."
