import type { Metadata } from "next";

import { ContactHero } from "@/components/contact/ContactHero";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { EnquiryForm } from "@/components/contact/EnquiryForm";
import { FadeRise } from "@/components/home/fade-rise";
import { getProductNames } from "@/features/products/queries";
import { getSiteSettings } from "@/features/settings/queries";
import { SITE_BASE_URL } from "@/config/site";

/**
 * Contact screen — DESIGN.md §8 ("showroom address, phone, email, opening
 * hours, map placeholder, enquiry form"), assembled in the Stitch export's
 * order (project 5487036220347946674, screen dd947c6e346f4112b7d618349a8172f2):
 * page header band → 2-column section (details + WhatsApp CTA + map | enquiry
 * form card).
 *
 * Phase 3.2 (owner wiring): the page fetches the public site settings
 * (server-side; src/config/site.ts stays the client fallback) and the
 * published catalogue names for the enquiry form's product dropdown. The
 * form now submits to the submitEnquiry server action. Navbar, Footer and
 * the floating WhatsApp button come from the root layout (DESIGN.md §5a).
 */

export const metadata: Metadata = {
  title: "Contact",
  description: "Visit our showroom, call us or send an enquiry.",
  alternates: { canonical: `${SITE_BASE_URL}/contact` },
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const productNames = await getProductNames();

  return (
    <main>
      <ContactHero />
      <section className="bg-background">
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <FadeRise>
                <ContactInfo settings={settings} />
              </FadeRise>
            </div>
            {/* Phase 5.1: the form container fades and rises one beat after the
                details column (DESIGN.md §6). */}
            <div className="lg:col-span-6 lg:col-start-7">
              <FadeRise delay={0.12}>
                <EnquiryForm products={productNames} />
              </FadeRise>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
