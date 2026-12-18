import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { GateForm } from "./gate-form";

/**
 * Admin PIN gate (Phase 12b-frontend). Pre-login screen: /admin/login
 * redirects here when the `admin_pin_verified` cookie is missing (see
 * checkPinCookie() in src/lib/pin-middleware.ts), and verifyPin() issues the
 * cookie on success before sending the visitor on to /admin/login. The gate
 * is defense in depth only — Supabase Auth plus requireStaff() remain the
 * authorization layer (AGENTS.md §8), and this route is excluded from the
 * proxy's session redirect so it stays reachable signed-out.
 *
 * Server wrapper around the client GateForm, mirroring the login screen's
 * page/login-form split so the server-action import stays out of this
 * page's prerender graph.
 */

export const metadata: Metadata = {
  title: "Staff Access | Foshan Admin",
  robots: { index: false },
};

// Same route-segment config as every other admin page: the instant-
// navigation DOM cache restored a stale gate snapshot (leftover PIN input
// and a stuck "Verifying…" button) after sign-out. Request-bound rendering
// keeps each visit fresh — see src/app/(admin)/admin/dashboard/page.tsx.
export const instant = false;

export default function AdminGatePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12">
      {/* Same card shell as the sign-in screen (stone on the ivory body,
          hairline border, 44px targets) so the two pre-login steps read as
          one flow. */}
      <div className="w-full max-w-md rounded-lg border border-hairline bg-stone p-8 sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          {/* p-1 keeps the 40px mobile logo's hit area at 48px (≥44px
              touch target, DESIGN §10) — same pattern as the login page. */}
          <Link
            href="/"
            className="mb-6 inline-flex items-center p-1 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Image
              src="/brand/foshan_logo_mark_transparent.png"
              alt="Foshan Furniture Industry Limited"
              width={492}
              height={491}
              sizes="(min-width: 768px) 56px, 40px"
              className="h-10 w-auto object-contain md:h-14"
            />
          </Link>
          {/* Small uppercase label: Inter 12px / 0.12em tracking (DESIGN §4)
              via the tracking-label token; lowercase source text keeps the
              accessible name readable while CSS renders the capitals. */}
          <p className="mb-2 text-xs font-medium uppercase tracking-label text-taupe">
            Internal portal
          </p>
          <h1 className="font-heading text-3xl tracking-tight text-charcoal">
            Staff access
          </h1>
          <p className="mt-2 text-sm text-taupe">
            Enter the staff access PIN to continue.
          </p>
        </div>
        <GateForm />
      </div>
    </main>
  );
}
