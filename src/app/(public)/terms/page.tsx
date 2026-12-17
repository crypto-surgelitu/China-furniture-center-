import type { Metadata } from "next";

import { TermsContent } from "@/components/legal/TermsContent";
import { SITE_BASE_URL } from "@/config/site";

/**
 * Terms and Conditions screen — Stitch export (project 5487036220347946674,
 * screen b89a774dab834c00974374bda4a7fee8): page-header band + the two-column
 * editorial layout (sticky TOC + seven numbered clauses), all rendered by
 * TermsContent. Navbar, Footer and the floating WhatsApp button come from the
 * root layout (DESIGN.md §5a). Phase 5.3b: clause bodies hold the owner's
 * legal copy (see TermsContent); no backend, no forms, no data.
 *
 * The metadata title follows the owner's exact string for this screen; the
 * description is derived from the clause headings (no invented business facts).
 * openGraph/canonical stay queued for the SEO pass (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Terms and Conditions for Foshan Furniture Industry Limited — catalogue and enquiries, pricing, warranties, liability, intellectual property, governing law.",
  alternates: { canonical: `${SITE_BASE_URL}/terms` },
};

export default function TermsPage() {
  return (
    <main>
      <TermsContent />
    </main>
  );
}
