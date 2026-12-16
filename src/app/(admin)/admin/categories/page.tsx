import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { CategoriesHierarchy } from "@/components/admin/categories-hierarchy";
import { CategoryAddForm } from "@/components/admin/category-add-form";
import { buttonVariants } from "@/components/ui/button";
import { getCategories } from "@/features/categories/queries";
import type { CategoryTree } from "@/features/categories/types";
import { requireStaff } from "@/server/auth";

/**
 * Admin Categories (DESIGN.md §9 screen 11, Phase 3.9). requireStaff() is the
 * real gate (AGENTS.md §8). Rows come from the read contract `getCategories()`
 * (RLS returns categories to everyone), grouped into the two-level tree the
 * database enforces (`prevent_category_cycle()`).
 *
 * KNOWN GAP (docs/TASKS.md §6 NEEDS-BACKEND Phase 3.9): no category actions
 * exist — `createCategory`, `updateCategory`, `deleteCategory` and
 * `reorderCategories` are the proposed contract in docs/API.md §6 but are NOT
 * implemented, so every mutation affordance on this screen renders disabled,
 * including "+ Add category" (the /admin/categories/new route does not exist
 * either). Flip each control to a live action when the backend contracts land.
 *
 * Render shape follows the Phase 3.6 admin convention: `await connection()` +
 * the data subtree behind Suspense.
 */

export const metadata: Metadata = {
  title: "Categories — Foshan Furniture Industry Limited",
  description:
    "Category management in the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

function CategoriesSkeleton() {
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

async function CategoriesData() {
  await connection();

  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  const categories = await getCategories();
  const groups: CategoryTree[] = categories
    .filter((category) => category.parentId === null)
    .map((category) => ({
      ...category,
      children: categories.filter((child) => child.parentId === category.id),
    }));

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-hairline pb-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl tracking-tight text-charcoal">
            Categories
          </h1>
          <p className="mt-1 text-sm text-taupe">
            Organize showroom collections and sub-categories.
          </p>
        </div>
        <button
          type="button"
          disabled
          className={buttonVariants({
            className: "min-h-11 px-5 py-2.5 tracking-label",
          })}
        >
          <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
          + Add category
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CategoriesHierarchy groups={groups} />
        </div>
        <div className="lg:col-span-4">
          <CategoryAddForm
            parents={groups.map(({ id, name }) => ({ id, name }))}
          />
        </div>
      </div>
    </>
  );
}

export default function AdminCategoriesPage() {
  return (
    <AdminShell>
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesData />
      </Suspense>
    </AdminShell>
  );
}
