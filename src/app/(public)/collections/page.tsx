import type { Metadata } from "next";

import { CollectionsHero } from "@/components/collections/CollectionsHero";
import { CollectionsToolbar } from "@/components/collections/CollectionsToolbar";
import { LoadMoreButton } from "@/components/collections/LoadMoreButton";
import { ProductGrid } from "@/components/collections/ProductGrid";
import { SubCategoryChips } from "@/components/collections/SubCategoryChips";
import { SITE_BASE_URL } from "@/config/site";
import { getCategories } from "@/features/categories/queries";
import { getProducts } from "@/features/products/queries";
import { hasSupabase } from "@/lib/env";

/**
 * Collections ("Furniture") screen — DESIGN.md §8 screen 2, assembled in the
 * owner-specified order: hero → toolbar → sub-category chips → product grid →
 * load more. Phase 3.2 (owner wiring): the grid renders the published
 * catalogue from the backend. Phase 3.4: the toolbar gets the real category
 * filters (getCategories → tabs linking to /collections/{slug}) and the real
 * piece count; sub-category chips and "Load more" stay static — the
 * getProducts contract has no sub-category/pagination options yet (docs/TASKS.md
 * §6). Title and
 * description come from the Stitch export's own <title>/subtext (no invented
 * copy). The Navbar, Footer and WhatsApp button come from the root layout
 * (DESIGN.md §5a).
 */

export const metadata: Metadata = {
  title: "Furniture Catalogue",
  description:
    "Explore our curated pieces for home, office, and outdoor living.",
  alternates: { canonical: `${SITE_BASE_URL}/collections` },
};

export default async function CollectionsPage() {
  const products = await getProducts();
  const categories = await getCategories();

  return (
    <main>
      <CollectionsHero />
      {/* undefined = no backend configured → static tabs + [XX] count;
          an array (including []) = real data → real filters/real count */}
      <CollectionsToolbar
        categories={hasSupabase ? categories : undefined}
        count={hasSupabase ? products.length : undefined}
      />
      <SubCategoryChips />
      {/* undefined = no backend configured → static placeholder cards;
          an array (including []) = real catalogue data → real grid/empty state */}
      <ProductGrid products={hasSupabase ? products : undefined} />
      <LoadMoreButton />
    </main>
  );
}
