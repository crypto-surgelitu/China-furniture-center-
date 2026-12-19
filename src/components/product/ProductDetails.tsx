import { FadeRise } from "@/components/home/fade-rise";
import type { Product } from "@/features/products/types";

/**
 * Product details — Stitch export (project 5487036220347946674, screen
 * f2f1022b58004413b1ab39a68cff7c50): the warm-stone band with the export's
 * stacked sections — "Craftsmanship & Details" (h2 + description) and
 * "Specifications" (h3 + a hairline-divided definition list). No tabs and no
 * "Care Instructions" (owner 2026-12-14: export sections only).
 *
 * Phase 13p (owner bug sweep): this band renders ONLY admin-controlled data.
 * The export's hardcoded marketing paragraphs, its bracketed placeholder rows
 * and its 2 static lifestyle photos were fake content the owner could not
 * edit — all three are gone. Spec rows come from the product's `specification`
 * field (admin-editable since Phase 13p via the product form) and a row with
 * no value is not rendered at all; a product with neither description nor
 * specs renders no band.
 */

const SPEC_ROWS = [
  { key: "dimensions", label: "Dimensions" },
  { key: "material", label: "Material" },
  { key: "colour", label: "Colour" },
  { key: "seating_capacity", label: "Seating capacity" },
  { key: "finish", label: "Finish" },
] as const;

/** A spec value is text only when the admin actually entered one. */
function specText(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

export function ProductDetails({ product }: { product?: Product | null }) {
  const description =
    product?.description && product.description.trim().length > 0
      ? product.description
      : null;

  const specValues = product?.specification ?? null;
  const specRows = SPEC_ROWS.map((row) => ({
    label: row.label,
    text: specText(specValues?.[row.key]),
  })).filter((row) => row.text !== null);

  // Nothing admin-controlled to show: no fake copy, no empty section.
  if (description === null && specRows.length === 0) return null;

  return (
    <section className="border-y border-border bg-secondary">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="mb-16 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            <div className={specRows.length > 0 ? "lg:col-span-6" : "lg:col-span-12"}>
              <h2 className="mb-5 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                Craftsmanship &amp; Details
              </h2>
              {description !== null ? (
                <p className="text-lg text-foreground">{description}</p>
              ) : null}
            </div>
            {specRows.length > 0 ? (
              <div className="lg:col-span-6">
                <h3 className="mb-6 font-heading text-2xl tracking-tight text-foreground">
                  Specifications
                </h3>
                <dl className="divide-y divide-border border-y border-border">
                  {specRows.map((row) => (
                    <div key={row.label} className="grid grid-cols-2 gap-4 py-4">
                      <dt className="text-xs font-medium uppercase tracking-label text-foreground">
                        {row.label}
                      </dt>
                      <dd className="text-right font-body text-foreground">
                        {row.text}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
