import Image from "next/image";

import { FadeRise } from "@/components/home/fade-rise";
import type { Product } from "@/features/products/types";

/**
 * Product details — Stitch export (project 5487036220347946674, screen
 * f2f1022b58004413b1ab39a68cff7c50): the warm-stone band with the export's
 * stacked sections — "Craftsmanship & Details" (h2 + description) and
 * "Specifications" (h3 + a hairline-divided definition list) — then the
 * export's 2 lifestyle photos in a 4:3 row. No tabs and no "Care
 * Instructions" (owner 2026-12-14: export sections only).
 *
 * Phase 3.2 (owner wiring): with a `product`, the first description paragraph
 * and the specification rows render the real catalogue data (spec keys:
 * dimensions, material, colour, seating_capacity, finish — null values drop
 * their row). Without data the export copy and placeholder rows stay.
 */

const SPEC_ROWS = [
  { key: "dimensions", label: "Dimensions" },
  { key: "material", label: "Material" },
  { key: "colour", label: "Colour" },
  { key: "seating_capacity", label: "Seating capacity" },
  { key: "finish", label: "Finish" },
] as const;

const FALLBACK_DESCRIPTION =
  "Designed for quiet permanence, this piece balances architectural proportion with tactile warmth. Every curve is hand-tailored over a kiln-dried hardwood frame, offering deep, supportive seating suited to both private residences and executive lounges.";

const lifestyleImages = [
  {
    src: "/images/product-lifestyle-01.webp",
    alt: "A serene, editorial luxury living room featuring a sculptural ivory sofa beside a travertine plinth table and tall sheer linen curtains. Warm afternoon sunlight casts soft architectural shadows across limestone flooring, evoking a calm gallery-like atmosphere.",
  },
  {
    src: "/images/product-lifestyle-02.webp",
    alt: "An intimate corner of a contemporary showroom displaying a walnut-framed armchair, ceramic vessel, and textured bouclé sofa against a warm stone wall. Soft natural light highlights the tactile materiality and restrained minimalist composition.",
  },
] as const;

export function ProductDetails({ product }: { product?: Product | null }) {
  const description =
    product?.description && product.description.length > 0
      ? product.description
      : FALLBACK_DESCRIPTION;

  const specValues = product?.specification ?? null;

  return (
    <section className="border-y border-border bg-secondary">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="mb-16 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <h2 className="mb-5 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                Craftsmanship &amp; Details
              </h2>
              <p className="mb-5 text-lg text-foreground">{description}</p>
              <p className="text-foreground">
                Available in a curated selection of natural weaves and sustainably
                sourced timber finishes. Our showroom specialists are available to
                assist with custom dimensions, fabric swatches, and bespoke project
                requirements.
              </p>
            </div>
            <div className="lg:col-span-6">
              <h3 className="mb-6 font-heading text-2xl tracking-tight text-foreground">
                Specifications
              </h3>
              <dl className="divide-y divide-border border-y border-border">
                {SPEC_ROWS.map((row) => {
                  const value = specValues?.[row.key];
                  const text =
                    typeof value === "string" && value.length > 0
                      ? value
                      : typeof value === "number"
                        ? String(value)
                        : null;
                  if (specValues !== null && text === null) return null;
                  return (
                    <div key={row.key} className="grid grid-cols-2 gap-4 py-4">
                      <dt className="text-xs font-medium uppercase tracking-label text-foreground">
                        {row.label}
                      </dt>
                      <dd className="text-right font-body text-foreground">
                        {text ?? "[VALUE HERE]"}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {lifestyleImages.map((image) => (
              <div
                key={image.src}
                className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
