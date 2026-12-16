import type { Metadata } from "next";

import { ConfirmationContent } from "@/components/enquiry/ConfirmationContent";
import { SuggestedPieces } from "@/components/enquiry/SuggestedPieces";

/**
 * Enquiry Confirmation screen — DESIGN.md §8 ("small thank-you state"), built
 * from the Stitch export (project 5487036220347946674, screen
 * 9a8068c85e124fe5a3f3a793b9da5d49): centred confirmation content, hairline
 * divider, then the "Suggested pieces" row. No personal data is read from the
 * URL and the page is noindexed (docs/TASKS.md §2 #6 spec). Navbar, Footer and
 * the floating WhatsApp button come from the root layout (DESIGN.md §5a).
 * Route: /enquiry-confirmation (owner-specified flat route).
 */

export const metadata: Metadata = {
  title: "Enquiry Confirmation — Foshan Furniture Industry Limited",
  description: "Our team will get back to you shortly.",
  robots: { index: false },
};

export default function EnquiryConfirmationPage() {
  return (
    <main>
      <ConfirmationContent />
      <div className="mx-auto max-w-content px-6">
        <div className="border-t border-border" />
      </div>
      <SuggestedPieces />
    </main>
  );
}
