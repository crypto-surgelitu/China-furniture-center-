import type { Metadata } from "next";

import { BrandStatement } from "@/components/home/BrandStatement";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { ContactStrip } from "@/components/home/ContactStrip";
import { FeaturedPieces } from "@/components/home/FeaturedPieces";
import { Hero } from "@/components/home/Hero";
import { SITE_BASE_URL } from "@/config/site";

export const metadata: Metadata = {
  title: {
    absolute: "Foshan Furniture Industry Limited | Luxury Furniture Kenya",
  },
  description:
    "Integrated furniture company specializing in design, manufacturing, and sales. Serving the Kenyan market with end-to-end solutions from Foshan.",
  alternates: { canonical: `${SITE_BASE_URL}/` },
};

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
