import { unstable_cache } from "next/cache";

import { hasSupabase } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase-server";
import { categoryRowSchema } from "./schemas";
import type { Category, CategoryTree } from "./types";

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
