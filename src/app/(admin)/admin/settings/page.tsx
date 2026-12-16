import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSiteSettings } from "@/features/settings/queries";
import { EMPTY_SETTINGS } from "@/features/settings/types";
import { requireStaff } from "@/server/auth";

/**
 * Admin Settings (DESIGN.md §9 screen 13 — the final admin screen, Phase
 * 3.11). requireStaff() is the real gate (AGENTS.md §8). The row comes from
 * `getSiteSettings()` (single site_settings row, id = 1) and prefills the
 * RHF form; saving calls the live `updateSiteSettings(input)` staff action
 * from the form. Known gaps (docs/TASKS.md §6): the export's "Social links"
 * and "Account (change password)" sections have no backend contract and
 * render disabled.
 *
 * Render shape follows the Phase 3.6 admin convention: `await connection()` +
 * the data subtree behind Suspense.
 */

export const metadata: Metadata = {
  title: "Settings — Foshan Furniture Industry Limited",
  description:
    "Showroom contact settings in the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

function SettingsSkeleton() {
  return (
    <div className="animate-pulse space-y-8 motion-reduce:animate-none md:space-y-10">
      <div className="space-y-3 border-b border-hairline pb-8">
        <div className="h-9 w-48 bg-stone" />
        <div className="h-4 w-96 max-w-full bg-stone" />
      </div>
      <AdminCard className="h-96" />
    </div>
  );
}

async function SettingsData() {
  await connection();

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  const settings = await getSiteSettings();

  return (
    <>
      <div className="border-b border-hairline pb-8">
        <h1 className="font-heading text-3xl tracking-tight text-charcoal">
          Settings
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Manage showroom contact details, opening hours, social profiles, and
          administrator credentials.
        </p>
      </div>

      <SettingsForm settings={settings ?? EMPTY_SETTINGS} />
    </>
  );
}

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsData />
      </Suspense>
    </AdminShell>
  );
}
