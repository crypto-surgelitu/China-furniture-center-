import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductForm } from "@/components/admin/ProductForm";
import { buttonVariants } from "@/components/ui/button";
import { getCategories } from "@/features/categories/queries";
import { getProducts } from "@/features/products/queries";
import { productIdSchema } from "@/features/products/schemas";
import { requireStaff } from "@/server/auth";

/**
 * Admin "Edit product" route (DESIGN.md §9 "Add / Edit product", Phase 3.7).
 * The shared ProductForm is pre-filled from the server fetch below and its
 * `updateProduct({ productId, ...formData })` submit. requireStaff() is the
 * real gate (AGENTS.md §8).
 *
 * KNOWN GAP (docs/TASKS.md §6 NEEDS-BACKEND — `getAdminProduct`): no
 * staff-gated product read exists yet (docs/API.md §14 lists
 * `getAdminProduct` as not implemented), so the fetch uses the only read
 * contract available, `getProducts()`, which runs on the anonymous client:
 * it returns published, non-deleted rows only and is capped at 50. A draft
 * or soft-deleted product therefore shows the "Product not found" state
 * below until the staff-gated `getAdminProduct(productId)` contract lands.
 *
 * Same render shape as the dashboard (docs/TASKS.md Phase 3.6 convention):
 * `await connection()` + the data subtree behind Suspense.
 */

export const metadata: Metadata = {
  title: "Edit product — Foshan Furniture Industry Limited",
  description:
    "Edit a catalogue product in the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

type AdminEditProductPageProps = {
  params: Promise<{ id: string }>;
};

function EditProductSkeleton() {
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

function ProductNotFound() {
  return (
    <AdminCard className="p-6 md:p-8">
      <h1 className="font-heading text-3xl tracking-tight text-charcoal">
        Product not found
      </h1>
      <p className="mt-3 text-sm text-taupe">
        This product does not exist, or it is not available for editing.
      </p>
      <div className="mt-6">
        <Link
          href="/admin/dashboard"
          className={buttonVariants({ variant: "outline" })}
        >
          Back to dashboard
        </Link>
      </div>
    </AdminCard>
  );
}

async function EditProductData({ params }: AdminEditProductPageProps) {
  await connection();

  const { id } = await params;
  const parsedId = productIdSchema.safeParse(id);

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  if (!parsedId.success) return <ProductNotFound />;

  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ limit: 50 }),
  ]);
  const product = products.find((item) => item.id === parsedId.data);

  if (!product) return <ProductNotFound />;

  return (
    <ProductForm
      mode="edit"
      categories={categories.filter((category) => category.parentId === null)}
      product={product}
    />
  );
}

export default function AdminEditProductPage({
  params,
}: AdminEditProductPageProps) {
  return (
    <AdminShell>
      <Suspense fallback={<EditProductSkeleton />}>
        <EditProductData params={params} />
      </Suspense>
    </AdminShell>
  );
}
