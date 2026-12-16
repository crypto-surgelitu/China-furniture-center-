import type { ReactNode } from "react";

/**
 * Admin route group (Phase 3.5b): deliberately bare — NO public
 * Navbar/Footer/WhatsApp, so admin routes render chrome-free until the F7
 * admin shell (sidebar + top bar) is built here. Authorisation is not this
 * layout's job: src/proxy.ts gates unauthenticated /admin/* traffic and
 * requireStaff() runs inside every admin page (except the /admin/login entry
 * point) and every admin server action
 * (AGENTS.md §8 — middleware alone is never the authorisation layer).
 */
export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
