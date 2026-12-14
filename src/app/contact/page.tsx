import type { Metadata } from "next";

import { ContactHero } from "@/components/contact/ContactHero";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { EnquiryForm } from "@/components/contact/EnquiryForm";
import { FadeRise } from "@/components/home/fade-rise";

/**
 * Contact screen — DESIGN.md §8 ("showroom address, phone, email, opening
 * hours, map placeholder, enquiry form"), assembled in the Stitch export's
 * order (project 5487036220347946674, screen dd947c6e346f4112b7d618349a8172f2):
 * page header band → 2-column section (details + WhatsApp CTA + map | enquiry
 * form card). The form is VISUAL ONLY — Phase 3 wires it to submitEnquiry/Brevo
 * (docs/TASKS.md §6). Navbar, Footer and the floating WhatsApp button come from
 * the root layout (DESIGN.md §5a). This route resolves the "Plan Your Visit"
 * link shipped on the About screen (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Contact us — Foshan Furniture Industry Limited",
  description: "Visit our showroom, call us or send an enquiry.",
};

export default function ContactPage() {
  return (
    <main>
      <ContactHero />
      <section className="bg-background">
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <FadeRise>
                <ContactInfo />
              </FadeRise>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <FadeRise>
                <EnquiryForm />
              </FadeRise>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
