import Link from "next/link";

import { EmptyState } from "@/components/shared/EmptyState";
import { ProductCard } from "@/components/shared/ProductCard";
import { normalizePublicImagePath } from "@/lib/utils";
import type { Product } from "@/features/products/types";

/**
 * Collections product grid — DESIGN.md §5 product card (4:5 image, thin
 * hairline, small uppercase category label, serif name, price with struck
 * through old price when on offer, "Read more" outline button) at the
 * owner-specified grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-3, gap-6).
 *
 * Phase 3.2 (owner wiring): the page fetches the published catalogue and
 * passes it in `products`; each card renders real data with a "Read more"
 * link. Without data (unconfigured env / empty table) the grid keeps the
 * previous static placeholder pieces, so the screen never breaks.
 *
 * Phase 12c (empty-state guard): a real empty array renders the shared
 * branded EmptyState ("No pieces in this category yet" + "Back to all
 * furniture" link) inside the section band instead of an empty grid under a
 * lone "0 pieces" toolbar — never a white void. Used by /collections,
 * /collections/[category] and any other caller passing [].
 */

type CataloguePiece = {
  image: string;
  alt: string;
  category: "Home Furniture" | "Office Furniture" | "Outdoor & More";
  offer: boolean;
};

const pieces: readonly CataloguePiece[] = [
  {
    image: "/images/furniture-product-01.webp",
    alt: "A bespoke three-seater linen sofa with warm walnut timber legs set inside a serene, sunlit minimalist luxury showroom.",
    category: "Home Furniture",
    offer: true,
  },
  {
    image: "/images/furniture-product-02.webp",
    alt: "An architectural executive desk crafted from rich smoked oak veneer with brushed bronze accents in a quiet, gallery-like office showroom.",
    category: "Office Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-03.webp",
    alt: "A sculpted teakwood outdoor lounge chair with weather-resistant ivory cushions placed on a sunlit stone terrace.",
    category: "Outdoor & More",
    offer: false,
  },
  {
    image: "/images/furniture-product-04.webp",
    alt: "A low-profile boucle accent armchair with a curved ash wood frame in a tranquil sitting room vignette.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-05.webp",
    alt: "An ergonomic high-back executive leather chair upholstered in warm cognac-taupe full-grain leather with a matte charcoal aluminum base.",
    category: "Office Furniture",
    offer: true,
  },
  {
    image: "/images/furniture-product-06.webp",
    alt: "A solid travertine and walnut dining table surrounded by minimalist wishbone chairs in a sunlit editorial dining space.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-07.webp",
    alt: "A woven synthetic-rattan outdoor bistro set with two armchairs and a round travertine-top table on a coastal stone balcony.",
    category: "Outdoor & More",
    offer: true,
  },
  {
    image: "/images/furniture-product-08.webp",
    alt: "A long minimalist conference table in matte walnut with concealed cable management, paired with sleek taupe upholstered chairs in a bright architectural boardroom.",
    category: "Office Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-09.webp",
    alt: "A sculptural fluted travertine coffee table resting on a hand-knotted wool rug in a serene living room setting.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-10.webp",
    alt: "A minimalist powder-coated charcoal aluminum outdoor sun lounger with plush ivory linen-weave cushions beside a calm courtyard pool.",
    category: "Outdoor & More",
    offer: false,
  },
  {
    image: "/images/furniture-product-11.webp",
    alt: "A low-slung walnut and cane credenza sideboard styled with ceramic vessels in a warm, sunlit sitting room.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-12.webp",
    alt: "A tall architectural open-shelf bookcase crafted from blackened steel and warm oak shelves in a serene executive study.",
    category: "Office Furniture",
    offer: false,
  },
];

export function ProductGrid({ products }: { products?: Product[] }) {
  // Audit fix: `undefined` means the page has no backend to read from
  // (static placeholder cards, as before); an array — including an empty one —
  // is real catalogue data, so an empty array renders a proper empty state.
  return (
    <section aria-label="Catalogue products" className="bg-secondary">
      {/* Phase 7 (performance): grid items render statically with a plain CSS
          transition instead of one Framer Motion island per card (the large
          shop grid can hold 50 rows); the empty-state panel keeps FadeRise. */}
      <div className="mx-auto max-w-content px-6 pt-12 md:pt-16">
        {products !== undefined && products.length === 0 ? (
          /* Phase 12c: real empty catalogue — a branded message inside the
              band (mirrors the /search no-results panel), never an empty
              grid under a lone "0 pieces" toolbar. */
          <EmptyState title="No pieces in this category yet">
            <Link
              href="/collections"
              className="inline-flex min-h-11 items-center justify-center font-body text-label-sm font-medium uppercase tracking-label text-foreground transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              Back to all furniture
            </Link>
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {products === undefined
              ? pieces.map((piece) => (
                  <li key={piece.image}>
                    <div className="h-full transition-all duration-300">
                      <ProductCard
                        image={piece.image}
                        alt={piece.alt}
                        category={piece.category}
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        offer={piece.offer}
                        titleAs="h2"
                      />
                    </div>
                  </li>
                ))
              : products.map((product) => {
                  const image = normalizePublicImagePath(
                    product.images[0] ?? product.imageUrl ?? "",
                  );
                  return (
                    <li key={product.id}>
                      <div className="h-full transition-all duration-300">
                        <ProductCard
                          image={image}
                          alt={product.name}
                          category={product.categoryName ?? "Home Furniture"}
                          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                          offer={product.oldPrice !== null}
                          titleAs="h2"
                          name={product.name}
                          price={product.price}
                          oldPrice={product.oldPrice}
                          href={`/products/${product.slug}`}
                        />
                      </div>
                    </li>
                  );
                })}
          </ul>
        )}
      </div>
    </section>
  );
}
