import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductForm } from "@/components/admin/ProductForm";
import { getCategories } from "@/features/categories/queries";
import { requireStaff } from "@/server/auth";

/**
 * Admin "Add product" route (DESIGN.md §9 "Add / Edit product", Phase 3.7).
 * requireStaff() is the real gate (the proxy is only the outer layer,
 * AGENTS.md §8). Data arrives through the feature contracts only:
 * `getCategories()` for the category dropdown (top-level categories — the
 * export's Category list is the three parent categories). The RHF + Zod
 * form and its `createProduct` submit live in the shared ProductForm.
 *
 * Same render shape as the dashboard (docs/TASKS.md Phase 3.6 convention for
 * admin screens 9-12): `await connection()` + the data subtree behind
 * Suspense, because the cached queries make the route partially
 * prerenderable and Next's blocking prerender rejects the clock reads inside
 * Supabase's session handling.
 */

export const metadata: Metadata = {
  title: "Add product — Foshan Furniture Industry Limited",
  description:
    "Add a catalogue product in the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

function NewProductSkeleton() {
  return (
    <div className="animate-pulse space-y-8 motion-reduce:animate-none md:space-y-10">
      <div className="space-y-3 border-b border-hairline pb-6">
        <div className="h-4 w-36 bg-stone" />
        <div className="h-9 w-64 bg-stone" />
      </div>
      <AdminCard className="h-72" />
      <AdminCard className="h-56" />
    </div>
  );
}

async function NewProductData() {
  await connection();

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  const categories = (await getCategories()).filter(
    (category) => category.parentId === null,
  );

  return <ProductForm mode="create" categories={categories} />;
}

export default function AdminNewProductPage() {
  return (
    <AdminShell>
      <Suspense fallback={<NewProductSkeleton />}>
        <NewProductData />
      </Suspense>
    </AdminShell>
  );
}
