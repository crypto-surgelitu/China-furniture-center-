import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { FadeRise } from "@/components/home/fade-rise";
import { ProductCard } from "@/components/shared/ProductCard";
import { getFeaturedProducts } from "@/features/products/queries";
import { hasSupabase } from "@/lib/env";
import { normalizePublicImagePath } from "@/lib/utils";

/**
 * Home featured pieces — rebuilt to the Stitch Home export (screen
 * 0ee4ba0ff813468aa291b1e3d02ebdaa): an ivory band whose header row pairs a
 * label-sm eyebrow + headline-lg "Featured Pieces" with a "Request full
 * catalogue" label-md link, closed by a hairline rule, then the 3-column card
 * grid (gap-6). The export band is ivory (the stone band below belongs to the
 * brand statement), so this section no longer paints the stone background.
 *
 * Phase 3.2 (owner wiring): the section reads the published FEATURED catalogue
 * pieces (getFeaturedProducts — DESIGN.md §8, max 6–8) and renders real
 * names/prices/categories with "Read more" links. When the catalogue is
 * unavailable (no Supabase env, empty table), it falls back to the previous
 * static placeholder pieces so the screen never breaks.
 *
 * Motion (Phase 5.1 kept): header reveals first, cards stagger 80ms per beat.
 */

type FeaturedPiece = {
  image: string;
  alt: string;
  category: "Home & Living" | "Office" | "Outdoor";
};

const fallbackPieces: readonly FeaturedPiece[] = [
  { image: "/images/featured-sofa.webp", alt: "Sofa", category: "Home & Living" },
  {
    image: "/images/featured-dining-table.webp",
    alt: "Dining table",
    category: "Home & Living",
  },
  { image: "/images/featured-bed.webp", alt: "Bed", category: "Home & Living" },
  {
    image: "/images/featured-office-chair.webp",
    alt: "Office chair",
    category: "Office",
  },
  {
    image: "/images/featured-outdoor-chair.webp",
    alt: "Outdoor chair",
    category: "Outdoor",
  },
  {
    image: "/images/featured-conference-table.webp",
    alt: "Conference table",
    category: "Office",
  },
];

export async function FeaturedPieces() {
  const products = await getFeaturedProducts(6);
  // Audit fix: distinguish "no backend configured" (static placeholder cards,
  // as before) from a real, configured catalogue with no featured rows yet
  // (a genuine empty state — never fake placeholder products).
  const hasCatalogue = hasSupabase && products.length > 0;

  return (
    <section aria-label="Featured pieces" className="bg-background">
      <div className="mx-auto max-w-content px-6 pb-20 md:pb-28">
        <FadeRise>
          <div className="mb-10 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 font-body text-label-sm uppercase tracking-label text-taupe">
                Curated Selection
              </p>
              <h2 className="font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                Featured Pieces
              </h2>
            </div>
            <Link
              href="#contact"
              className="inline-flex min-h-11 items-center gap-1 font-body text-label-md tracking-label text-foreground transition-colors duration-300 hover:text-brand-red"
            >
              <span>Request full catalogue</span>
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </Link>
          </div>
        </FadeRise>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {hasCatalogue
            ? products.map((product, index) => {
                const image = normalizePublicImagePath(
                  product.images[0] ?? product.imageUrl ?? "",
                );
                return (
                  <li key={product.id}>
                    <FadeRise delay={Math.min(index, 5) * 0.08} className="h-full">
                      <ProductCard
                        image={image}
                        alt={product.name}
                        category={product.categoryName ?? "Home Furniture"}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        offer={product.oldPrice !== null}
                        titleAs="h3"
                        name={product.name}
                        price={product.price}
                        oldPrice={product.oldPrice}
                        href={`/products/${product.slug}`}
                      />
                    </FadeRise>
                  </li>
                );
              })
            : hasSupabase
              ? (
                  <li className="col-span-full border border-border bg-background p-8 text-center md:col-span-2 lg:col-span-3">
                    <p className="font-heading text-headline-sm text-foreground">
                      Featured pieces coming soon
                    </p>
                    <p className="mt-2 font-body text-body-md text-taupe">
                      Explore the full collection in the meantime.
                    </p>
                  </li>
                )
              : fallbackPieces.map((piece, index) => (
                  <li key={piece.image}>
                    <FadeRise delay={Math.min(index, 5) * 0.08} className="h-full">
                      <ProductCard
                        image={piece.image}
                        alt={piece.alt}
                        category={piece.category}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        titleAs="h3"
                      />
                    </FadeRise>
                  </li>
                ))}
        </ul>
      </div>
    </section>
  );
}
