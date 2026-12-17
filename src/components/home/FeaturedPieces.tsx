import { FadeRise } from "@/components/home/fade-rise";
import { ProductCard } from "@/components/shared/ProductCard";
import { getFeaturedProducts } from "@/features/products/queries";
import { hasSupabase } from "@/lib/env";
import { normalizePublicImagePath } from "@/lib/utils";

/**
 * Home featured pieces — DESIGN.md §8 ("featured pieces", max 6–8) and §5
 * (product card: 4:5 image with a thin hairline, small uppercase category
 * label, serif name, price, "Read more" outline button). The card is an ivory
 * panel with a hairline border (owner card spec) so the taupe category label
 * meets WCAG AA (5.18:1 on ivory).
 *
 * Phase 3.2 (owner wiring): the section reads the published FEATURED
 * catalogue pieces (getFeaturedProducts — DESIGN.md §8 "featured pieces",
 * max 6–8; the earlier owner note said getProducts().slice(0,6), superseded
 * by the audit fix-threshold + DESIGN.md §8 semantics — recorded in
 * docs/TASKS.md §7) and renders real names/prices/categories with "Read
 * more" links. When the catalogue is unavailable (no Supabase env, empty
 * table), it falls back to the previous static placeholder pieces so the
 * screen never breaks.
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
    <section className="bg-secondary">
      <div className="mx-auto max-w-content px-6 py-16 md:py-24 lg:py-32">
        <FadeRise>
          <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
            Featured pieces
          </h2>
        </FadeRise>
        {/* Phase 5.1: each card reveals on its own beat (80ms stagger, capped)
            — DESIGN.md §6 fade-and-rise. h-full keeps the row heights even. */}
        <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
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
                  <li className="col-span-full border border-border bg-background p-8 text-center sm:col-span-2 lg:col-span-3">
                    <p className="font-heading text-2xl text-foreground">
                      Featured pieces coming soon
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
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
