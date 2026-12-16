import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsTable } from "@/components/admin/products-table";
import { buttonVariants } from "@/components/ui/button";
import { getProducts } from "@/features/products/queries";
import { requireStaff } from "@/server/auth";

/**
 * Admin Products list (DESIGN.md §9 screen 9, Phase 3.8). requireStaff() is
 * the real gate (AGENTS.md §8). Rows come from the read contract
 * `getProducts()` and the delete flow from `deleteProduct(productId)`
 * (soft delete) inside ProductsTable.
 *
 * KNOWN GAP (docs/TASKS.md §6 NEEDS-BACKEND — `getAdminProducts`): the only
 * product read contract runs on the anonymous client, so it returns
 * published, non-deleted rows only (50-row cap): the drafts the Stitch
 * export shows cannot appear here until the staff-gated products read
 * lands. The rest of the export's controls (category/status filters, bulk
 * actions, pagination) wait on backend contracts too — `bulkDeleteProducts`
 * and pagination are explicitly unimplemented (docs/API.md §14).
 *
 * Same render shape as the dashboard (docs/TASKS.md Phase 3.6 convention):
 * `await connection()` + the data subtree behind Suspense.
 */

export const metadata: Metadata = {
  title: "Products — Foshan Furniture Industry Limited",
  description: "Catalogue products in the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

function ProductsSkeleton() {
  return (
    <div className="animate-pulse space-y-8 motion-reduce:animate-none md:space-y-10">
      <div className="space-y-3 border-b border-hairline pb-6">
        <div className="h-9 w-48 bg-stone" />
        <div className="h-4 w-96 max-w-full bg-stone" />
      </div>
      <AdminCard className="h-96" />
    </div>
  );
}

async function ProductsData() {
  await connection();

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  const products = await getProducts({ limit: 50 });

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl tracking-tight text-charcoal">
            Products
          </h1>
          <p className="mt-1 text-sm text-taupe">
            Manage your curated showroom catalogue, pricing, and featured
            pieces.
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

      <ProductsTable products={products} />
    </>
  );
}

export default function AdminProductsPage() {
  return (
    <AdminShell>
      <Suspense fallback={<ProductsSkeleton />}>
        <ProductsData />
      </Suspense>
    </AdminShell>
  );
}
