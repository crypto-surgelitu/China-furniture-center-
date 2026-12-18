# docs/STACK.md — Tech stack

The stack for China Furniture Center: an enquiry-led luxury furniture catalogue for Foshan Furniture Industry Limited (Kenya). There is no cart, no checkout and no customer login, so every choice below supports browsing, editorial presentation and a short, smooth enquiry path.

| Area | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Styling | Tailwind CSS + shadcn/ui |
| Motion | Framer Motion |
| Database, Auth, Storage | Supabase (PostgreSQL, Row Level Security, Storage) |
| Transactional email | Brevo API |
| Forms and validation | React Hook Form + Zod |
| Testing | Playwright (E2E) + Vitest (unit) |
| Error monitoring | Sentry (`@sentry/nextjs`) |
| Package manager | pnpm |

## Why each choice

- **Next.js (App Router)** — Server Components render the catalogue, product pages and admin views quickly and keep product content SEO-friendly. The App Router holds the shared navbar/footer and the admin shell in nested layouts, so they stay identical on every screen (DESIGN.md §5a). Client JavaScript is limited to what the gallery and enquiry forms need.
- **Tailwind CSS + shadcn/ui** — Tailwind encodes the design tokens (brand red, ivory, warm stone, hairline — DESIGN.md §3) once and applies them consistently. shadcn/ui adds accessible primitives (dialogs, forms, tables) that we theme to the editorial look instead of importing a heavyweight design system.
- **Framer Motion** — Delivers the restrained fade-and-rise, slow image zoom and gallery cross-fades in DESIGN.md §6, with reduced-motion support, while staying light for mobile performance.
- **Supabase (PostgreSQL, Auth, Storage)** — One managed service for the whole backend: PostgreSQL for products, categories and enquiries; Row Level Security to keep private admin data private; Auth for staff-only admin access; Storage for product imagery. Right-sized for a catalogue that never takes payments.
- **Brevo API (transactional email)** — Sends enquiry notifications to the team and confirmations to customers over a simple HTTP API (no SDK dependency) with a free tier that fits a small catalogue. Sending sits behind a provider-agnostic interface so the provider can change without touching features (see `INTEGRATIONS.md` §5 and `docs/API.md`).
- **React Hook Form + Zod** — Accessible, performant forms with one Zod schema validating both the client and the server boundary — the public enquiry form and the admin product, category and settings forms.
- **Playwright + Vitest** — Playwright covers the real journeys end to end (browse → product detail → enquiry, plus admin login and product management); Vitest covers schemas, formatting and pure logic quickly in CI.
- **Sentry (@sentry/nextjs)** — One SDK covers the browser, Node.js and Edge runtimes with error reporting and 10% trace sampling; the root error boundary (`src/app/global-error.tsx`) reports crashes the layouts cannot catch. Source-map upload stays a CI-only step, so no Sentry auth secrets ever touch the repo.
- **pnpm** — Fast, disk-efficient installs with a strict lockfile, so local development and CI resolve identical dependency trees.

## Deliberately out of scope

- No shopping cart, checkout or payment gateway — the site is an enquiry-led catalogue (DESIGN.md §1).
- No customer accounts — admin access is staff-only; visitors enquire via form or WhatsApp.
