import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { RecentEnquiriesTable } from "@/components/admin/recent-enquiries-table";
import { RecentProductsList } from "@/components/admin/recent-products-list";
import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { listAdminEnquiries } from "@/features/enquiries/queries";
import {
  getAdminProducts,
  getProductNames,
  getProducts,
  listPublishedSlugs,
} from "@/features/products/queries";
import { requireStaff } from "@/server/auth";

/**
 * Admin dashboard (DESIGN.md §9 screen 8, Phase 3.6). requireStaff() is the
 * real gate — non-staff visitors are redirected to /admin/login even if
 * middleware were bypassed (the proxy is the outer gate). Data comes only
 * from the feature contracts: getProducts/getProductNames/listPublishedSlugs
 * (catalogue reads), getAdminProducts (staff read: all non-deleted products,
 * drafts included — Total products and Drafts counts) and listAdminEnquiries
 * (staff read: New enquiries count, runs its own requireStaff too).
 * "+ Add product" links to /admin/products/new (Phase 3.7).
 *
 * All reads and the greeting date live in DashboardData, behind Suspense
 * after await connection(): the route became partially prerenderable once
 * the cached queries were added, and Next's blocking prerender rejects the
 * clock reads inside Supabase's session handling ("unstable value
 * Date.now()" — nextjs.org/docs/messages/blocking-prerender-current-time).
 * The documented remedy is exactly this shape: request-time render of the
 * data subtree inside a Suspense boundary.
 */

export const metadata: Metadata = {
  title: "Dashboard — Foshan Furniture Industry Limited",
  description: "Admin dashboard for the Foshan Furniture Industry Limited catalogue.",
  robots: { index: false },
};

// The dashboard reads the staff session (cookies) plus live tables — a
// blocking, per-request route (Next 16 cacheComponents precedent).
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-8 motion-reduce:animate-none md:space-y-10">
      <div className="space-y-3 border-b border-hairline pb-6">
        <div className="h-9 w-56 bg-stone" />
        <div className="h-4 w-28 bg-stone" />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <AdminCard key={i} className="p-6">
            <div className="h-3 w-24 bg-stone" />
            <div className="mt-3 h-9 w-16 bg-stone" />
          </AdminCard>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <AdminCard className="h-96 lg:col-span-7" />
        <AdminCard className="h-96 lg:col-span-5" />
      </div>
    </div>
  );
}

async function DashboardData() {
  await connection();

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  const [
    products,
    adminProducts,
    enquiries,
    newEnquiries,
    publishedSlugs,
    productNames,
  ] = await Promise.all([
    getProducts({ limit: 4 }),
    getAdminProducts(),
    listAdminEnquiries({ limit: 5 }),
    listAdminEnquiries({ status: "new", limit: 50 }),
    listPublishedSlugs(),
    getProductNames(),
  ]);

  const productNameById = Object.fromEntries(
    productNames.map((p) => [p.id, p.name]),
  );
  const totalProducts = adminProducts.length;
  const draftCount = adminProducts.filter((p) => p.status === "draft").length;

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl tracking-tight text-charcoal">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-taupe">
            {dateFormat.format(new Date())}
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className={buttonVariants({
            className: "min-h-11 px-5 py-2.5 tracking-label",
          })}
        >
          <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
          + Add product
        </Link>
      </div>

      <section
        aria-label="Site stats"
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard label="Total products" value={String(totalProducts)} />
        <StatCard label="Published" value={String(publishedSlugs.length)} />
        <StatCard label="Drafts" value={String(draftCount)} />
        <StatCard label="New enquiries" value={String(newEnquiries.length)} accent />
      </section>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RecentEnquiriesTable
            enquiries={enquiries}
            productNameById={productNameById}
          />
        </div>
        <div className="lg:col-span-5">
          <RecentProductsList products={products} />
        </div>
      </section>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardData />
      </Suspense>
    </AdminShell>
  );
}
