import type { Metadata } from "next";

import { PrivacyContent } from "@/components/legal/PrivacyContent";

/**
 * Privacy Policy screen — Stitch export (project 5487036220347946674,
 * screen 68acc639f59a46cb9595e851592a8bbf): page-header band + the two-column
 * editorial layout (sticky TOC + intro + six numbered clauses + contact box),
 * all rendered by PrivacyContent. Navbar, Footer and the floating WhatsApp
 * button come from the root layout (DESIGN.md §5a). Static placeholder screen
 * — clause bodies are the export's [PRIVACY POLICY CONTENT HERE] until the
 * owner supplies legal copy (DESIGN.md §11); no backend, no forms, no data.
 *
 * The metadata title follows the owner's exact string for this screen; the
 * description is derived from the export's own clause headings (no invented
 * business facts, <=160 chars). openGraph/canonical stay queued for the SEO
 * pass (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Privacy Policy | Foshan Furniture",
  description:
    "Privacy Policy for Foshan Furniture Industry Limited - what we collect, how enquiries are used, retention and security, your rights, and contact.",
};

export default function PrivacyPage() {
  return (
    <main>
      <PrivacyContent />
    </main>
  );
}
