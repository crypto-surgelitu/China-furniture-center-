import type { Metadata } from "next";

import { PrivacyContent } from "@/components/legal/PrivacyContent";
import { SITE_BASE_URL } from "@/config/site";

/**
 * Privacy Policy screen — Stitch export (project 5487036220347946674,
 * screen 68acc639f59a46cb9595e851592a8bbf): page-header band + the two-column
 * editorial layout (sticky TOC + intro + six numbered clauses + contact box),
 * all rendered by PrivacyContent. Navbar, Footer and the floating WhatsApp
 * button come from the root layout (DESIGN.md §5a). Phase 5.3b: clause bodies
 * hold the owner's legal copy (see PrivacyContent); no backend, no forms,
 * no data.
 *
 * The metadata title follows the owner's exact string for this screen; the
 * description is derived from the export's own clause headings (no invented
 * business facts, <=160 chars). openGraph/canonical stay queued for the SEO
 * pass (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for Foshan Furniture Industry Limited - what we collect, how enquiries are used, retention and security, your rights, and contact.",
  alternates: { canonical: `${SITE_BASE_URL}/privacy` },
};

export default function PrivacyPage() {
  return (
    <main>
      <PrivacyContent />
    </main>
  );
}
