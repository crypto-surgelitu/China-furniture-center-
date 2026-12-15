import { FadeRise } from "@/components/home/fade-rise";
import { cn } from "@/lib/utils";

/**
 * Terms and Conditions content — Stitch export (project 5487036220347946674,
 * screen b89a774dab834c00974374bda4a7fee8): a page-header band ("Legal"
 * eyebrow, headline, last-updated line) followed by the export's two-column
 * editorial layout — a sticky left table of contents and seven numbered
 * clauses in the right column, each an h2 with hairline dividers.
 *
 * The export ships every clause body as the placeholder
 * [TERMS AND CONDITIONS CONTENT HERE] (DESIGN.md §11) — rendered verbatim until
 * the owner supplies the legal copy; the export's date field uses the owner's
 * [EFFECTIVE DATE HERE] placeholder (task instruction 2026-12-15). The TOC is
 * plain anchor links with the export's initial active state on clause 1 — the
 * export's inline scroll-spy script is deliberately not ported (record in
 * docs/TASKS.md if the owner wants it). Taupe-on-ivory copy uses
 * text-muted-foreground (5.18:1, AA); the export's charcoal/90 body maps to
 * text-foreground (no opacity dimming).
 */

const clauses = [
  { id: "overview", title: "1. Overview" },
  { id: "catalogue-pricing", title: "2. Catalogue & Pricing" },
  { id: "enquiries-quotations", title: "3. Enquiries & Quotations" },
  { id: "custom-orders", title: "4. Custom & Bespoke Orders" },
  { id: "delivery-inspection", title: "5. Delivery & Inspection" },
  { id: "warranty-care", title: "6. Warranty & Care" },
  { id: "governing-law", title: "7. Governing Law" },
] as const;

export function TermsContent() {
  return (
    <>
      {/* Page header band — export: bg-ivory + bottom hairline (tokens only). */}
      <section className="border-b border-border bg-background">
        <FadeRise>
          <div className="mx-auto max-w-content px-6 py-16 md:py-24">
            <p className="mb-4 text-xs font-medium uppercase tracking-label text-muted-foreground">
              Legal
            </p>
            <h1 className="mb-4 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
              Terms and Conditions
            </h1>
            <p className="text-base text-muted-foreground">
              Last updated: [EFFECTIVE DATE HERE]
            </p>
          </div>
        </FadeRise>
      </section>

      {/* Two-column editorial layout — sticky TOC + numbered clauses. */}
      <section className="bg-background">
        <FadeRise>
          <div className="mx-auto max-w-content px-6 py-16 md:py-24">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-6">
              <aside className="lg:col-span-3">
                <div className="lg:sticky lg:top-28">
                  <p className="mb-5 text-xs font-medium uppercase tracking-label text-muted-foreground">
                    Contents
                  </p>
                  <nav
                    aria-label="Table of Contents"
                    className="flex flex-col border-l border-border"
                  >
                    {clauses.map((clause, index) => (
                      <a
                        key={clause.id}
                        href={`#${clause.id}`}
                        /* "location" (not "page") marks position within this
                           document — ARIA-correct for same-page fragments. */
                        aria-current={index === 0 ? "location" : undefined}
                        className={cn(
                          "-ml-px flex min-h-11 items-center border-l-2 py-2 pl-4 text-sm transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
                          index === 0
                            ? "border-primary font-medium text-primary"
                            : "border-transparent text-muted-foreground hover:text-primary",
                        )}
                      >
                        {clause.title}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              {/* The legal document body is the self-contained composition →
                  <article> (audit finding #1); clauses stay <section>s. */}
              <article className="space-y-14 lg:col-span-8 lg:col-start-5">
                {clauses.map((clause, index) => (
                  <section
                    key={clause.id}
                    id={clause.id}
                    className={cn(
                      "scroll-mt-24",
                      index === 0
                        ? "pt-2"
                        : "border-t border-border pt-12",
                    )}
                  >
                    <h2 className="mb-5 font-heading text-2xl tracking-tight text-foreground">
                      {clause.title}
                    </h2>
                    <div className="space-y-4 text-base leading-relaxed text-foreground">
                      <p>[TERMS AND CONDITIONS CONTENT HERE]</p>
                    </div>
                  </section>
                ))}
              </article>
            </div>
          </div>
        </FadeRise>
      </section>
    </>
  );
}
