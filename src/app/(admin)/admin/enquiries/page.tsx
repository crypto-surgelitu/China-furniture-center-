import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { z } from "zod";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { EnquiriesTable } from "@/components/admin/enquiries-table";
import { EnquiryDetailPanel } from "@/components/admin/enquiry-detail-panel";
import { buttonVariants } from "@/components/ui/button";
import { getEnquiries } from "@/features/enquiries/actions";
import { getProductNames } from "@/features/products/queries";
import { requireStaff } from "@/server/auth";

/**
 * Admin Enquiries (DESIGN.md §9 screen 12, Phase 3.10). requireStaff() is the
 * real gate (AGENTS.md §8) — `getEnquiries()` re-checks it and returns
 * `ActionResult<AdminEnquiry[]>`. The list is wired LIVE; the status select
 * (rows + detail panel) is wired to `updateEnquiryStatus()`. Known gaps
 * (docs/TASKS.md §6): "Delete" is disabled — no delete contract exists and
 * enquiries are never hard-deleted by design (AGENTS.md §8); "+ Add enquiry"
 * is disabled — enquiries arrive through the public form only. The `?view=`
 * query parameter selects the detail panel and is validated with Zod at the
 * boundary (AGENTS.md §7); all PII renders server-side only.
 *
 * Render shape follows the Phase 3.6 admin convention: `await connection()` +
 * the data subtree behind Suspense.
 */

type PageProps = {
  searchParams: Promise<{ view?: string | string[] }>;
};

export const metadata: Metadata = {
  title: "Enquiries — Foshan Furniture Industry Limited",
  description:
    "Customer enquiry inbox in the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

function EnquiriesSkeleton() {
  return (
    <div className="animate-pulse space-y-8 motion-reduce:animate-none md:space-y-10">
      <div className="space-y-3 border-b border-hairline pb-8">
        <div className="h-9 w-48 bg-stone" />
      </div>
      <AdminCard className="h-96" />
    </div>
  );
}

async function EnquiriesData({
  searchParams,
}: {
  searchParams: PageProps["searchParams"];
}) {
  await connection();

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  const [result, names] = await Promise.all([
    getEnquiries(),
    getProductNames(),
  ]);
  const enquiries = result.ok ? result.data : [];
  const productNameById = Object.fromEntries(
    names.map((entry) => [entry.id, entry.name]),
  );

  const params = await searchParams;
  const parsed = z
    .uuid()
    .safeParse(typeof params.view === "string" ? params.view : undefined);
  const selectedId = parsed.success ? parsed.data : null;
  const selected = enquiries.find((entry) => entry.id === selectedId) ?? null;

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-hairline pb-8 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-heading text-3xl tracking-tight text-charcoal">
          Enquiries
        </h1>
        <button
          type="button"
          disabled
          className={buttonVariants({
            className: "min-h-11 px-5 py-2.5 tracking-label",
          })}
        >
          <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
          + Add enquiry
        </button>
      </div>

      {result.ok ? null : (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
        >
          <p className="text-sm text-charcoal">
            The enquiry list could not be loaded. Please try again.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <EnquiriesTable
            enquiries={enquiries}
            productNameById={productNameById}
            selectedId={selectedId}
          />
        </div>
        <div className="min-w-0 xl:col-span-4">
          <EnquiryDetailPanel
            enquiry={selected}
            productNameById={productNameById}
          />
        </div>
      </div>
    </>
  );
}

export default function AdminEnquiriesPage({ searchParams }: PageProps) {
  return (
    <AdminShell>
      <Suspense fallback={<EnquiriesSkeleton />}>
        <EnquiriesData searchParams={searchParams} />
      </Suspense>
    </AdminShell>
  );
}
