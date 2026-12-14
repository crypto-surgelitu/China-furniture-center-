import { FadeRise } from "@/components/home/fade-rise";
import { ProductCard } from "@/components/shared/ProductCard";

/**
 * Enquiry confirmation "Suggested pieces" section — Stitch export (project
 * 5487036220347946674, screen 9a8068c85e124fe5a3f3a793b9da5d49): a headed
 * 3-piece row below the confirmation content. Cards are the SHARED ProductCard
 * (owner direction 2026-12-14 — no new card variant; established ivory-panel
 * card with the [PRODUCT NAME HERE]/[PRICE HERE] placeholders). Category labels
 * and alt texts are the export's own; no offer markers on these cards. Static
 * placeholders only — "Read more" becomes a product link in Phase 3.
 */

const suggestedPieces = [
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

export function SuggestedPieces() {
  return (
    <section>
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <h2 className="mb-10 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
            Suggested pieces
          </h2>
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {suggestedPieces.map((piece) => (
              <li key={piece.image}>
                <ProductCard
                  image={piece.image}
                  alt={piece.alt}
                  category={piece.category}
                  sizes="(min-width: 768px) 33vw, 100vw"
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
