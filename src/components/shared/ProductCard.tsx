import Image from "next/image";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Shared product card — the single card implementation, rebuilt to the Stitch
 * Home export card (project 5487036220347946674, screen 0ee4ba0ff813468aa291b1e3d02ebdaa):
 * hairline-bordered panel, 4:5 image with a hairline under it (hover zoom
 * 1.05 / 500ms), a meta row (category label-sm taupe | "Offer" label-sm brand
 * red), the name in title-lg serif, the price in title-md Inter with a
 * struck-through body-sm old price, and a full-width outline "Read more" that
 * fills brand red on hover (DESIGN.md §5).
 *
 * Props preserve each call site's behaviour: `sizes` differs per grid
 * breakpoints (Home 640px, Collections 768px) and `titleAs` keeps the
 * original heading levels (h3 on Home, h2 in Collections).
 *
 * Deviations: the export card is white (no white token exists here — the
 * hairline border defines the panel on ivory); "Read more" keeps the 44px
 * minimum tap height required for mobile (export: 38px).
 *
 * Phase 3.2: `name`, `price`, `oldPrice` and `href` carry real catalogue data;
 * when absent the card keeps the DESIGN.md §11 placeholders and the inert
 * button (the established fallback pattern).
 */

type ProductCardProps = {
  image: string;
  alt: string;
  category: string;
  sizes: string;
  offer?: boolean;
  titleAs?: "h2" | "h3";
  name?: string;
  price?: number | null;
  oldPrice?: number | null;
  href?: string;
};

const PLACEHOLDER_NAME = "[PRODUCT NAME HERE]";
const PLACEHOLDER_PRICE = "[PRICE HERE]";
const PLACEHOLDER_OLD_PRICE = "[OLD PRICE HERE]";

export function ProductCard({
  image,
  alt,
  category,
  sizes,
  offer = false,
  titleAs: Title = "h3",
  name,
  price,
  oldPrice,
  href,
}: ProductCardProps) {
  const priceText =
    typeof price === "number"
      ? formatPrice(price)
      : name !== undefined
        ? "Price on request"
        : PLACEHOLDER_PRICE;
  const oldPriceText =
    typeof oldPrice === "number"
      ? formatPrice(oldPrice)
      : name === undefined
        ? PLACEHOLDER_OLD_PRICE
        : null;

  const readMoreClasses =
    "mt-auto w-full min-h-11 border-foreground px-4 py-2.5 text-label-md tracking-label text-foreground hover:border-brand-red hover:bg-brand-red hover:text-primary-foreground";

  return (
    <article className="flex h-full flex-col border border-border bg-background">
      <div className="group relative aspect-[4/5] overflow-hidden border-b border-border bg-secondary">
        {image ? (
          <Image
            src={image}
            alt={alt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          // A catalogue row without an image must never borrow another
          // product's photo (audit fix): show a neutral token panel instead.
          <div
            aria-hidden="true"
            className="flex size-full items-center justify-center bg-secondary text-label-sm uppercase tracking-label text-foreground"
          >
            No image
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="font-body text-label-sm uppercase tracking-label text-taupe">
            {category}
          </p>
          {offer ? (
            <span className="font-body text-label-sm uppercase tracking-label text-brand-red">
              Offer
            </span>
          ) : null}
        </div>
        <Title className="mb-2 font-heading text-title-lg text-foreground">
          {name ?? PLACEHOLDER_NAME}
        </Title>
        <div className="mb-6 flex items-baseline gap-3">
          <span className="font-body text-title-md text-foreground">
            {priceText}
          </span>
          {offer && oldPriceText ? (
            <span className="font-body text-body-sm text-taupe line-through">
              {oldPriceText}
            </span>
          ) : null}
        </div>
        {href ? (
          // Plain Link on the button styles (Phase 5.1 bugfix): Base UI's
          // Button `render={<Link/>}` raised the Button/Link render conflict.
          <Link
            href={href}
            className={cn(buttonVariants({ variant: "outline" }), readMoreClasses)}
          >
            Read more
          </Link>
        ) : (
          <Button type="button" variant="outline" className={readMoreClasses}>
            Read more
          </Button>
        )}
      </div>
    </article>
  );
}
