import Image from "next/image";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * Product details — Stitch export (project 5487036220347946674, screen
 * f2f1022b58004413b1ab39a68cff7c50): the warm-stone band with the export's
 * stacked sections — "Craftsmanship & Details" (h2 + the export's two
 * description paragraphs) and "Specifications" (h3 + a hairline-divided
 * definition list of the five spec rows) — then the export's 2 lifestyle
 * photos in a 4:3 row. No tabs and no "Care Instructions" (owner 2026-12-14:
 * export sections only; that file name changed from ProductTabs.tsx for the
 * same reason). All copy is the export's own or DESIGN.md §11 placeholders.
 * Taupe-on-stone would be 4.46:1 (below WCAG AA), so the copy uses
 * text-foreground — the recorded contrast decision (docs/TASKS.md §7).
 */

const specifications = [
  "Dimensions",
  "Material",
  "Colour",
  "Seating capacity",
  "Finish",
] as const;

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

export function ProductDetails() {
  return (
    <section className="border-y border-border bg-secondary">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 lg:py-24">
          <div className="mb-16 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <h2 className="mb-5 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                Craftsmanship & Details
              </h2>
              <p className="mb-5 text-lg text-foreground">
                Designed for quiet permanence, this piece balances architectural
                proportion with tactile warmth. Every curve is hand-tailored over a
                kiln-dried hardwood frame, offering deep, supportive seating suited
                to both private residences and executive lounges.
              </p>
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
                {specifications.map((label) => (
                  <div key={label} className="grid grid-cols-2 gap-4 py-4">
                    <dt className="text-xs font-medium uppercase tracking-label text-foreground">
                      {label}
                    </dt>
                    <dd className="text-right font-body text-foreground">
                      [VALUE HERE]
                    </dd>
                  </div>
                ))}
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
