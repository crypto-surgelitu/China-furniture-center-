import type { Metadata } from "next";

import { AboutHero } from "@/components/about/AboutHero";
import { BrandStory } from "@/components/about/BrandStory";
import { Capabilities } from "@/components/about/Capabilities";
import { Craftsmanship } from "@/components/about/Craftsmanship";
import { ValuesOrShowroom } from "@/components/about/ValuesOrShowroom";
import { VisitOrEnquire } from "@/components/about/VisitOrEnquire";
import { SITE_BASE_URL } from "@/config/site";

/**
 * About screen — DESIGN.md §8 ("story, craftsmanship, values, imagery"),
 * assembled in the Stitch export's order (project 5487036220347946674, screen
 * 7a03ca09a73c4707b00e1a3c8e92be62): hero → story → capabilities →
 * craftsmanship → showroom → visit/enquire. Title is the export's own
 * <title>; the description is the company profile (DESIGN.md §1a). Navbar,
 * Footer and WhatsApp button come from the root layout (DESIGN.md §5a).
 * Route: /about (src/config/site.ts navLinks).
 */

export const metadata: Metadata = {
  title: "About",
  description:
    "Founded in 2012 in Mombasa, Kenya, Foshan Furniture Industry Limited is an integrated furniture company specializing in design, manufacturing, and sales.",
  alternates: { canonical: `${SITE_BASE_URL}/about` },
};

export default function AboutPage() {
  return (
    <main>
      <AboutHero />
      <BrandStory />
      <Capabilities />
      <Craftsmanship />
      <ValuesOrShowroom />
      <VisitOrEnquire />
    </main>
  );
}
