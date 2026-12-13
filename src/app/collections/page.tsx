import type { Metadata } from "next";

import { CollectionsHero } from "@/components/collections/CollectionsHero";
import { CollectionsToolbar } from "@/components/collections/CollectionsToolbar";
import { LoadMoreButton } from "@/components/collections/LoadMoreButton";
import { ProductGrid } from "@/components/collections/ProductGrid";
import { SubCategoryChips } from "@/components/collections/SubCategoryChips";

/**
 * Collections ("Furniture") screen — DESIGN.md §8 screen 2, assembled in the
 * owner-specified order: hero → toolbar → sub-category chips → product grid →
 * load more. Title and description come from the Stitch export's own
 * <title>/subtext (no invented copy). The Navbar, Footer and WhatsApp button
 * come from the root layout (DESIGN.md §5a). Route: /collections — the "All
 * Furniture" destination in the shared Navbar/Footer; that label is defined
 * locally in components/layout/, while src/config/site.ts navLinks carries the
 * category links (/collections/home|office|outdoor).
 */

export const metadata: Metadata = {
  title: "Furniture Catalogue — Foshan Furniture Industry Limited",
  description:
    "Explore our curated pieces for home, office, and outdoor living.",
};

export default function CollectionsPage() {
  return (
    <main>
      <CollectionsHero />
      <CollectionsToolbar />
      <SubCategoryChips />
      <ProductGrid />
      <LoadMoreButton />
    </main>
  );
}
