import { FadeRise } from "@/components/home/fade-rise";
import { EmptyState } from "@/components/shared/EmptyState";
import { ProductCard } from "@/components/shared/ProductCard";
import { getProducts } from "@/features/products/queries";
import { hasSupabase } from "@/lib/env";
import { normalizePublicImagePath } from "@/lib/utils";

/**
 * Enquiry confirmation "Suggested pieces" section — Stitch export (project
 * 5487036220347946674, screen 9a8068c85e124fe5a3f3a793b9da5d49): a headed
 * 3-piece row below the confirmation content. Cards are the SHARED ProductCard
 * (owner direction 2026-12-14 — no new card variant; established ivory-panel
 * card). No offer markers on these cards.
 *
 * Phase 3.4 (owner wiring): the section reads the first three published
 * catalogue pieces (getProducts, limit 3) and each card renders real data
 * with a "Read more" link — same pattern as FeaturedPieces. `undefined`
 * (no Supabase configured) keeps the Phase-2 static placeholder cards; a
 * configured-but-empty catalogue renders the proper empty state, never fake
 * products (audit rule).
 */

const suggestedFallback = [
  {
    image: "/images/suggested-armchair.webp",
    alt: "A sculptural minimalist armchair crafted from warm solid walnut wood and upholstered in textured natural ivory bouclé fabric, photographed in a serene architectural showroom. Soft diffused daylight illuminates the refined grain and clean proportions against a muted warm stone backdrop, evoking editorial luxury and quiet craftsmanship.",
    category: "Home Furniture",
  },
  {
    image: "/images/suggested-coffee-table.webp",
    alt: "An architectural low-profile travertine and smoked oak coffee table resting on a woven natural wool rug in a sunlit luxury living space. The composition highlights crisp hairline edges, matte mineral textures, and a calm neutral palette of ivory and warm stone, captured in an editorial showroom style.",
    category: "Home Furniture",
  },
  {
    image: "/images/suggested-credenza.webp",
    alt: "A refined executive credenza in brushed bronze and dark stained ash wood, styled with a single ceramic vessel in a quiet gallery-like interior. Soft natural light casts gentle shadows across the minimalist silhouette, emphasizing understated luxury and bespoke craftsmanship in warm neutral tones.",
    category: "Office Furniture",
  },
] as const;

export async function SuggestedPieces() {
  const products = hasSupabase ? await getProducts({ limit: 3 }) : null;

  return (
    <section>
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <h2 className="mb-10 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
            Suggested pieces
          </h2>
          {products !== null && products.length === 0 ? (
            /* Phase 12c: shared branded empty state — copy unchanged from the
                previous inline panel (title + taupe subtext, hairline box). */
            <EmptyState
              title="No pieces to show yet"
              description="New pieces are added regularly. Please check back soon."
            />
          ) : (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {(products ?? suggestedFallback).map((piece) =>
                "id" in piece ? (
                  <li key={piece.id}>
                    <ProductCard
                      // Empty string (no image row and no cover) → ProductCard's
                      // neutral "No image" panel; never another piece's photo.
                      image={normalizePublicImagePath(
                        piece.images[0] ?? piece.imageUrl ?? "",
                      )}
                      alt={piece.name}
                      category={piece.categoryName ?? "Home Furniture"}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      titleAs="h3"
                      name={piece.name}
                      price={piece.price}
                      oldPrice={piece.oldPrice}
                      href={`/products/${piece.slug}`}
                    />
                  </li>
                ) : (
                  <li key={piece.image}>
                    <ProductCard
                      image={piece.image}
                      alt={piece.alt}
                      category={piece.category}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      titleAs="h3"
                    />
                  </li>
                ),
              )}
            </ul>
          )}
        </div>
      </FadeRise>
    </section>
  );
}
