import type { Metadata } from "next";

import { CollectionsHero } from "@/components/collections/CollectionsHero";
import { CollectionsToolbar } from "@/components/collections/CollectionsToolbar";
import { LoadMoreButton } from "@/components/collections/LoadMoreButton";
import { ProductGrid } from "@/components/collections/ProductGrid";
import { SubCategoryChips } from "@/components/collections/SubCategoryChips";
import { getProducts } from "@/features/products/queries";
import { hasSupabase } from "@/lib/env";

/**
 * Collections ("Furniture") screen — DESIGN.md §8 screen 2, assembled in the
 * owner-specified order: hero → toolbar → sub-category chips → product grid →
 * load more. Phase 3.2 (owner wiring): the grid renders the published
 * catalogue from the backend; the toolbar/chips/"Load more" remain static
 * placeholders until the filter contract lands (docs/TASKS.md §6). Title and
 * description come from the Stitch export's own <title>/subtext (no invented
 * copy). The Navbar, Footer and WhatsApp button come from the root layout
 * (DESIGN.md §5a).
 */

export const metadata: Metadata = {
  title: "Furniture Catalogue — Foshan Furniture Industry Limited",
  description:
    "Explore our curated pieces for home, office, and outdoor living.",
};

export default async function CollectionsPage() {
  const products = await getProducts();

  return (
    <main>
      <CollectionsHero />
      <CollectionsToolbar />
      <SubCategoryChips />
      {/* undefined = no backend configured → static placeholder cards;
          an array (including []) = real catalogue data → real grid/empty state */}
      <ProductGrid products={hasSupabase ? products : undefined} />
      <LoadMoreButton />
    </main>
  );
}
