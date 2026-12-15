import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireStaff } from "@/server/auth";

/**
 * Admin dashboard (DESIGN.md §9 screen 8, placeholder build). requireStaff()
 * is the real gate: non-staff and unauthenticated visitors are redirected to
 * /admin/login even if middleware were bypassed. Shows the signed-in staff
 * user from the verified session; the full dashboard lands with the admin
 * screen work (frontend).
 */

export const metadata: Metadata = {
  title: "Dashboard — Foshan Furniture Industry Limited",
  robots: { index: false },
};

// The dashboard reads the staff session (cookies) — a blocking, per-request
// route like the product page (Next 16 cacheComponents precedent).
export const instant = false;

export default async function AdminDashboardPage() {
  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  return (
    <main>
      <div className="mx-auto max-w-content px-6 py-16 md:py-24">
        <div className="rounded-lg border border-border bg-secondary p-8 md:p-12">
          <p className="mb-3 text-xs font-medium uppercase tracking-label text-muted-foreground">
            Admin panel
          </p>
          <h1 className="mb-4 font-heading text-4xl tracking-tight text-foreground">
            Admin Panel — Coming Soon
          </h1>
          <p className="mb-8 max-w-xl text-foreground">
            The catalogue management tools are being prepared. You are signed
            in as{" "}
            <span className="font-medium">
              {staff.data.email}
            </span>{" "}
            ({staff.data.role}).
          </p>
          <ul className="space-y-2 text-sm text-foreground">
            <li>Products list and editor</li>
            <li>Categories</li>
            <li>Enquiries</li>
            <li>Settings</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
