import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";
import { ProductCard } from "@/components/shared/ProductCard";

/**
 * Product detail "You may also like" row — Stitch export (project
 * 5487036220347946674, screen f2f1022b58004413b1ab39a68cff7c50): a headed
 * 4-piece row below the details band, rendered on the SHARED ProductCard
 * (owner 2026-12-14: reuse the one card, no new variant). The export's dead
 * "View all" href="#" gets the real destination /collections (owner's
 * "export labels, real destinations" precedent). Category labels and alt
 * texts are the export's own; [PRODUCT NAME HERE]/[PRICE HERE] are DESIGN.md
 * §11 placeholders until the catalogue data lands (Phase 3).
 */

const relatedPieces = [
  {
    image: "/images/product-related-01.webp",
    alt: "Minimalist lounge chair crafted in oiled European oak with natural linen cushions, photographed straight-on in a bright ivory-toned studio with soft diffused lighting.",
  },
  {
    image: "/images/product-related-02.webp",
    alt: "Sculptural travertine coffee table with rounded monolithic legs on a warm ivory background, illuminated by gentle gallery lighting.",
  },
  {
    image: "/images/product-related-03.webp",
    alt: "Architectural walnut dining table with tapered solid wood legs in a minimalist warm-toned showroom with soft natural daylight.",
  },
  {
    image: "/images/product-related-04.webp",
    alt: "Minimalist upholstered ottoman in warm oatmeal bouclé fabric with a recessed dark timber plinth, photographed in a calm architectural studio.",
  },
] as const;

export function RelatedProducts() {
  return (
    <section>
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-20 lg:py-28">
          <div className="mb-10 flex items-end justify-between gap-6">
            <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
              You may also like
            </h2>
            <Link
              href="/collections"
              className="inline-flex min-h-11 items-center text-xs font-medium uppercase tracking-label text-foreground transition-colors hover:text-primary"
            >
              View all
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedPieces.map((piece) => (
              <li key={piece.image}>
                <ProductCard
                  image={piece.image}
                  alt={piece.alt}
                  category="Home Furniture"
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  titleAs="h3"
                />
              </li>
            ))}
          </ul>
        </div>
      </FadeRise>
    </section>
  );
}
