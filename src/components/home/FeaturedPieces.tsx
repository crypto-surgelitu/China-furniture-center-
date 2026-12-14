import Image from "next/image";

import { Button } from "@/components/ui/button";
import { FadeRise } from "@/components/home/fade-rise";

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
                <article className="flex h-full flex-col border border-border bg-background">
                  <div className="group relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={piece.image}
                      alt={piece.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col items-start gap-2 p-6">
                    <p className="text-xs font-medium uppercase tracking-label text-muted-foreground">
                      {piece.category}
                    </p>
                    <h3 className="font-heading text-2xl text-foreground">
                      [PRODUCT NAME HERE]
                    </h3>
                    <p className="font-body font-medium text-foreground">
                      [PRICE HERE]
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2 min-h-11 border-foreground px-6 text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      Read more
                    </Button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </FadeRise>
      </div>
    </section>
  );
}
