import Image from "next/image";

import { Button } from "@/components/ui/button";

/**
 * Shared product card — the single card implementation, extracted verbatim from
 * src/components/home/FeaturedPieces.tsx and src/components/collections/
 * ProductGrid.tsx (owner direction 2026-12-14: reuse ONE card, no new variant;
 * offer/old-price behaviour preserved). DESIGN.md §5 product card: 4:5 image
 * with a thin hairline (ivory panel so the taupe label meets 5.18:1 on ivory —
 * docs/TASKS.md §7), small uppercase category label, serif name, price with a
 * struck-through old price when on offer, "Read more" outline button.
 *
 * Props preserve each call site's original behaviour exactly: `sizes` differs
 * per grid breakpoints (Home 640px, Collections 768px), and `titleAs` keeps the
 * original heading levels (h3 on Home, h2 in Collections) so each page's
 * accessibility outline is unchanged. Product values are the DESIGN.md §11
 * placeholders until the catalogue data lands (Phase 3).
 */

type ProductCardProps = {
  image: string;
  alt: string;
  category: string;
  sizes: string;
  offer?: boolean;
  titleAs?: "h2" | "h3";
};

export function ProductCard({
  image,
  alt,
  category,
  sizes,
  offer = false,
  titleAs: Title = "h3",
}: ProductCardProps) {
  return (
    <article className="flex h-full flex-col border border-border bg-background">
      <div className="group relative aspect-[4/5] overflow-hidden">
        <Image
          src={image}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
        />
        {offer ? (
          <span className="absolute top-3 left-3 border border-border bg-background/95 px-2.5 py-1 text-xs font-medium uppercase tracking-label text-primary">
            Offer
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col items-start gap-2 p-6">
        <p className="text-xs font-medium uppercase tracking-label text-muted-foreground">
          {category}
        </p>
        <Title className="font-heading text-2xl text-foreground">
          [PRODUCT NAME HERE]
        </Title>
        <p className="flex items-baseline gap-3">
          <span className="font-body font-medium text-foreground">
            [PRICE HERE]
          </span>
          {offer ? (
            <span className="font-body text-sm text-muted-foreground line-through">
              [OLD PRICE HERE]
            </span>
          ) : null}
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
  );
}
