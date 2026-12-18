import type { Metadata } from "next";

import { CollectionsHero } from "@/components/collections/CollectionsHero";
import { CollectionsToolbar } from "@/components/collections/CollectionsToolbar";
import { ProductGrid } from "@/components/collections/ProductGrid";
import { SITE_BASE_URL } from "@/config/site";
import { getCategories } from "@/features/categories/queries";
import { getProducts } from "@/features/products/queries";
import { hasSupabase } from "@/lib/env";

/**
 * Collections ("Furniture") screen — DESIGN.md §8 screen 2, assembled in the
 * owner-specified order: hero → toolbar → product grid. Phase 3.2 (owner
 * wiring): the grid renders the published catalogue from the backend.
 * Phase 3.4: the toolbar gets the real category filters (getCategories →
 * tabs linking to /collections/{slug}) and the real piece count. Phase 11b
 * (owner cleanup): the sub-category chips and "Load more" are no longer
 * rendered — neither ever filtered or paginated (the getProducts contract has
 * no sub-category/pagination options, docs/TASKS.md §6), and inert controls
 * read as broken UI. Their components stay in components/collections/ for the
 * phase that wires them (owner decision). Title and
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
      {/* undefined = no backend configured → static placeholder cards;
          an array (including []) = real catalogue data → real grid/empty state */}
      <ProductGrid products={hasSupabase ? products : undefined} />
    </main>
  );
}
