import type { Metadata } from "next";

import { TermsContent } from "@/components/legal/TermsContent";

/**
 * Terms and Conditions screen — Stitch export (project 5487036220347946674,
 * screen b89a774dab834c00974374bda4a7fee8): page-header band + the two-column
 * editorial layout (sticky TOC + seven numbered clauses), all rendered by
 * TermsContent. Navbar, Footer and the floating WhatsApp button come from the
 * root layout (DESIGN.md §5a). Static placeholder screen — clause bodies are
 * the export's [TERMS AND CONDITIONS CONTENT HERE] until the owner supplies
 * legal copy (DESIGN.md §11); no backend, no forms, no data.
 *
 * The metadata title follows the owner's exact string for this screen; the
 * description is derived from the export's own clause headings (no invented
 * business facts). openGraph/canonical stay queued for the SEO pass (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Terms and Conditions | Foshan Furniture",
  description:
    "Terms and Conditions for Foshan Furniture Industry Limited, covering catalogue and pricing, enquiries and quotations, custom and bespoke orders, delivery and inspection, warranty and care, and governing law.",
};

export default function TermsPage() {
  return (
    <main>
      <TermsContent />
    </main>
  );
}
