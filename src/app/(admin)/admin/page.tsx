import { redirect } from "next/navigation";

import { checkPinCookie } from "@/lib/pin-middleware";

/**
 * Admin entry point (Phase 13k). The route had no page, so a visitor holding
 * a Supabase session reached the App Router 404 instead of the PIN gate. The
 * proxy already bounces session-less requests to /admin/login, whose guard
 * forwards them to the gate; this page covers the remaining case:
 *
 *   PIN cookie missing -> /admin/gate
 *   PIN cookie present -> /admin/dashboard
 *
 * The dashboard's requireStaff() stays the authorization layer — the PIN
 * cookie is a pre-login gate signal only (AGENTS.md §8).
 */

// Reads request cookies through checkPinCookie(), so the route must render
// per request (same route-segment config as every other request-bound admin
// page, e.g. src/app/(admin)/admin/login/page.tsx).
export const instant = false;

export default async function AdminIndexPage() {
  const pinVerified = await checkPinCookie();

  redirect(pinVerified ? "/admin/dashboard" : "/admin/gate");
}
