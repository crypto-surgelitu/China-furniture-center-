import { BrandStatement } from "@/components/home/BrandStatement";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { ContactStrip } from "@/components/home/ContactStrip";
import { FeaturedPieces } from "@/components/home/FeaturedPieces";
import { Hero } from "@/components/home/Hero";

/**
 * Home — DESIGN.md §8 screen 1, sections in the DESIGN.md §11 order: hero,
 * category tiles, featured pieces, brand statement, showroom and contact
 * strip. The create-next-app boilerplate that lived here (auditor finding H2)
 * is fully replaced by this screen.
 */
export default function Home() {
  return (
    <main>
      <Hero />
      <CategoryTiles />
      <FeaturedPieces />
      <BrandStatement />
      <ContactStrip />
    </main>
  );
}
