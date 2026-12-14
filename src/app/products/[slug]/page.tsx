import type { Metadata } from "next";

import { FadeRise } from "@/components/home/fade-rise";
import { ProductDetails } from "@/components/product/ProductDetails";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { RelatedProducts } from "@/components/product/RelatedProducts";

/**
 * Product Detail screen — DESIGN.md §8, built from the Stitch export (project
 * 5487036220347946674, screen f2f1022b58004413b1ab39a68cff7c50): breadcrumb +
 * gallery/summary split, the warm-stone details band, then the "You may also
 * like" row. Navbar, Footer and the floating WhatsApp button come from the root
 * layout (DESIGN.md §5a).
 *
 * Phase 2 is visual-only (owner 2026-12-14): every value is a DESIGN.md §11
 * placeholder and the [slug] param is deliberately not consumed — Phase 3
 * wires the catalogue lookup through the backend queries/schemas contract
 * (validated there) and product JSON-LD structured data in the SEO pass.
 */

export const metadata: Metadata = {
  title: "FOSHAN — Product Detail",
  description:
    "Designed for quiet permanence, this piece balances architectural proportion with tactile warmth. Every curve is hand-tailored over a kiln-dried hardwood frame, offering deep, supportive seating suited to both private residences and executive lounges.",
};

// The route is dynamic by design (real slugs arrive in Phase 3). Phase 2
// prerenders the owner's verify slug via generateStaticParams and opts the
// segment into the documented blocking mode (`instant = false`) so unknown
// slugs render per request: a prerendered shell cannot freeze the shared
// Navbar's `usePathname()` for an unknown [slug] path (Next 16 cacheComponents,
// blocking-prerender-client-hook), which failed the build's export step, and
// `dynamic`/`dynamicParams` segment configs are rejected under cacheComponents.
// Phase 3 replaces this with catalogue slugs from the backend queries contract.
export const instant = false;

export function generateStaticParams() {
  return [{ slug: "sofa-test" }];
}

export default function ProductDetailPage() {
  return (
    <main>
      <div className="mx-auto max-w-content px-6 py-10 lg:py-16">
        <FadeRise>
          <ProductInfo>
            <ProductGallery />
          </ProductInfo>
        </FadeRise>
      </div>
      <ProductDetails />
      <RelatedProducts />
    </main>
  );
}
