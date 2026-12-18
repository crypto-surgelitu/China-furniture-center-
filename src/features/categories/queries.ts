import { unstable_cache } from "next/cache";

import { hasSupabase } from "@/lib/env";
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
} from "@/lib/supabase-server";
import { categoryRowSchema } from "./schemas";
import type { Category, CategoryTree, CategoryUsage } from "./types";

/**
 * Server-only category reads. RLS allows anonymous reads of all categories,
 * so no session is required. Cached with the `categories` tag (Next
 * unstable_cache) so prerendering works under cacheComponents and mutations
 * invalidate it. Empty results when Supabase is unconfigured.
 */

const cachedCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data) return [];

    const categories: Category[] = [];
    for (const item of data) {
      const parsed = categoryRowSchema.safeParse(item);
      if (!parsed.success) continue;
      categories.push({
        id: parsed.data.id,
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        imageUrl: parsed.data.image_url,
        parentId: parsed.data.parent_id,
        sortOrder: parsed.data.sort_order,
      });
    }

    return categories;
  },
  ["catalogue-categories"],
  { tags: ["categories"] },
);

export async function getCategories(): Promise<Category[]> {
  if (!hasSupabase) return [];
  return cachedCategories();
}

/** Top-level categories with their sub-categories (two levels maximum). */
export async function listCategoriesWithChildren(): Promise<CategoryTree[]> {
  const categories = await getCategories();

  return categories
    .filter((c) => c.parentId === null)
    .map((c) => ({
      ...c,
      children: categories.filter((child) => child.parentId === c.id),
    }));
}

/**
 * Staff-only usage counts for the category delete flow (Phase 9.6a).
 *
 * Re-checks the staff guard itself (the admin page already redirected) and
 * reads through the session client so RLS returns drafts and soft-deleted
 * products — those still block a delete through the on-delete-restrict
 * foreign keys. Returns `{}` on refusal or failure so the UI can fall back to
 * the action's own validation instead of inventing counts.
 */
export async function getCategoryUsage(): Promise<Record<string, CategoryUsage>> {
  if (!hasSupabase) return {};

  const { requireStaff } = await import("@/server/auth");
  const staff = await requireStaff();
  if (!staff.ok) return {};

  const supabase = await createSupabaseServerClient();
  const [categoryRows, productRows] = await Promise.all([
    supabase.from("categories").select("id, parent_id"),
    supabase.from("products").select("id, category_id, sub_category_id"),
  ]);

  if (categoryRows.error || productRows.error) return {};

  const usage: Record<string, CategoryUsage> = {};
  for (const category of categoryRows.data ?? []) {
    usage[category.id] = { productCount: 0, childCount: 0 };
  }
  for (const category of categoryRows.data ?? []) {
    if (category.parent_id === null) continue;
    const parent = usage[category.parent_id];
    if (parent) parent.childCount += 1;
  }
  for (const product of productRows.data ?? []) {
    const byCategory = usage[product.category_id];
    if (byCategory) byCategory.productCount += 1;
    if (product.sub_category_id !== null) {
      const bySubCategory = usage[product.sub_category_id];
      if (bySubCategory) bySubCategory.productCount += 1;
    }
  }

  return usage;
}
