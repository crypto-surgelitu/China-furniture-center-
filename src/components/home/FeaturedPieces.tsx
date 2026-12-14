import { FadeRise } from "@/components/home/fade-rise";
import { ProductCard } from "@/components/shared/ProductCard";

/**
 * Home featured pieces — DESIGN.md §8 ("featured pieces", max 6–8) and §5
 * (product card: 4:5 image with a thin hairline, small uppercase category
 * label, serif name, price, "Read more" outline button). The card is an ivory
 * panel with a hairline border (owner card spec) so the taupe category label
 * meets WCAG AA (5.18:1 on ivory; taupe on the stone section is 4.46:1 —
 * frontend-auditor 2026-12-14). All values are the DESIGN.md §11 bracketed
 * placeholders until real catalogue data lands in Part 2b.
 *
 * Category labels are mapped to what each image actually shows — the Part-1
 * audit found the Stitch export's labels shifted one slot against the images
 * (sofa / dining table / bed → Home & Living; office chair / conference table
 * → Office; outdoor chair → Outdoor). Do not re-copy a shifted label.
 */

type FeaturedPiece = {
  image: string;
  alt: string;
  category: "Home & Living" | "Office" | "Outdoor";
};

const featuredPieces: readonly FeaturedPiece[] = [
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

export function FeaturedPieces() {
  return (
    <section className="bg-secondary">
      <div className="mx-auto max-w-content px-6 py-16 md:py-24 lg:py-32">
        <FadeRise>
          <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
            Featured pieces
          </h2>
          <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPieces.map((piece) => (
              <li key={piece.image}>
                <ProductCard
                  image={piece.image}
                  alt={piece.alt}
                  category={piece.category}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  titleAs="h3"
                />
              </li>
            ))}
          </ul>
        </FadeRise>
      </div>
    </section>
  );
}
