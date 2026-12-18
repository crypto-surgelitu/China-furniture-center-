import { FadeRise } from "@/components/home/fade-rise";
import { cn } from "@/lib/utils";

/**
 * Terms and Conditions content — Stitch export layout (project
 * 5487036220347946674, screen b89a774dab834c00974374bda4a7fee8): a
 * page-header band ("Legal" eyebrow, headline, last-updated line) followed by
 * the two-column editorial layout — a sticky left table of contents and seven
 * numbered clauses in the right column, each an h2 with hairline dividers.
 *
 * Phase 5.3b (owner writing task): the export's [TERMS AND CONDITIONS CONTENT
 * HERE] placeholders are replaced with real copy covering the owner's spec —
 * catalogue/enquiry model (not a store), indicative product information,
 * enquiries and quotations, warranties and specifications, limitation of
 * liability, intellectual property, and governing law (Kenya) with the changes
 * rule. Clause titles 4–6 were realigned from the export's
 * Custom & Bespoke / Delivery & Inspection / Warranty & Care slots: the
 * business facts behind bespoke and delivery terms are unknown and must not be
 * invented (AGENTS.md §2), so those slots carry the liability/IP/warranty
 * clauses the owner asked for.
 *
 * ANTI-HALLUCINATION: no contact details, no prices; the company
 * registration number is unknown, so that clause is omitted from the overview
 * rather than filled (no number may be invented, AGENTS.md §2); no statute
 * section numbers. Effective date set by the owner brief (Phase 11b):
 * December 18, 2026. Taupe-on-ivory
 * copy uses text-muted-foreground (5.18:1, AA); body copy uses
 * text-foreground.
 */

type Clause = {
  id: string;
  title: string;
  body: string[];
};

const clauses: readonly Clause[] = [
  {
    id: "overview",
    title: "1. Overview",
    body: [
      "This website is an online catalogue and enquiry platform operated by Foshan Furniture Industry Limited of Mombasa, Kenya. It is not an online store.",
      "No sale, contract or payment is completed through this website. There is no shopping cart, checkout or payment facility: you browse the catalogue and enquire about the pieces you are interested in, and any order is agreed offline between you and the company — for example through an accepted written quotation.",
    ],
  },
  {
    id: "catalogue-pricing",
    title: "2. Catalogue & Pricing",
    body: [
      "Product information on this website — including prices, availability, images, dimensions, materials and finishes — is provided as an indicative guide and may change without notice.",
      "Nothing on this website constitutes a binding offer. Prices shown are indicative and are confirmed at enquiry; where a piece is marked “Price on request”, its price is quoted individually. Photographs are for illustration: colour, grain and texture can vary between pieces and images.",
    ],
  },
  {
    id: "enquiries-quotations",
    title: "3. Enquiries & Quotations",
    body: [
      "Sending an enquiry — through the enquiry form, by email, by phone or via WhatsApp — is not an order and does not create a contract.",
      "A binding agreement arises only when the company confirms your order in writing, for example by a quotation that you accept. Custom or bespoke pieces are quoted individually, and their specifications and terms are confirmed in writing before any order is placed.",
    ],
  },
  {
    id: "warranties-specifications",
    title: "4. Warranties & Specifications",
    body: [
      "Specifications, materials, finishes and dimensions for a purchased piece are confirmed at enquiry and recorded in your quotation or order confirmation. Any warranty for a piece is the warranty stated in that confirmation; nothing on this website adds to or replaces it.",
      "To the extent permitted by law, no warranty is implied by the content of this website.",
    ],
  },
  {
    id: "limitation-of-liability",
    title: "5. Limitation of Liability",
    body: [
      "The content of this website is provided for general information. To the fullest extent permitted by law, Foshan Furniture Industry Limited is not liable for any loss or damage arising from decisions made solely on the basis of website content — including reliance on indicative prices, availability or product descriptions.",
      "Nothing in these Terms limits any right you have under the laws of the Republic of Kenya that cannot be excluded by agreement.",
    ],
  },
  {
    id: "intellectual-property",
    title: "6. Intellectual Property",
    body: [
      "All content on this website — including photographs, product descriptions, branding, logos and the site design — is the property of Foshan Furniture Industry Limited and is protected by applicable intellectual property laws.",
      "You may not copy, reproduce, distribute or use any part of this website for commercial purposes without the company's prior written permission.",
    ],
  },
  {
    id: "governing-law",
    title: "7. Governing Law & Changes",
    body: [
      "These Terms are governed by the laws of the Republic of Kenya, and any dispute relating to this website or its content is subject to the jurisdiction of the Kenyan courts.",
      "We may update these Terms from time to time. The current version is always published on this page with its effective date, and your continued use of the website after an update means you accept the revised Terms.",
    ],
  },
];

export function TermsContent() {
  return (
    <>
      {/* Page-header band — export: bg-ivory + bottom hairline (tokens only). */}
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
              Last updated: December 18, 2026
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
                    {clauses.map((clause) => (
                      <a
                        key={clause.id}
                        href={`#${clause.id}`}
                        className="-ml-px flex min-h-11 items-center border-l-2 border-transparent py-2 pl-4 text-sm text-foreground transition-colors duration-200 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {clause.title}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              {/* The legal document body is the self-contained composition →
                  <article>; clauses stay <section>s. max-w-prose keeps the
                  legal copy at a readable measure (Phase 5.3b style rule). */}
              <article className="max-w-prose space-y-14 lg:col-span-8 lg:col-start-5">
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
                      {clause.body.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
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
