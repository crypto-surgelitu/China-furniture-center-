import type { Metadata } from "next";

import { ContactHero } from "@/components/contact/ContactHero";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { EnquiryForm } from "@/components/contact/EnquiryForm";
import { FadeRise } from "@/components/home/fade-rise";
import { getProductNames } from "@/features/products/queries";
import { getSiteSettings } from "@/features/settings/queries";
import type { SiteSettings } from "@/features/settings/types";
import { SITE_BASE_URL, siteConfig } from "@/config/site";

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

/**
 * LocalBusiness structured data (Phase 13h, DESIGN §7 / AGENTS §7): the
 * showroom's real NAP so search engines see the same details the page shows.
 * Every URL is absolute and derived from SITE_BASE_URL (i.e.
 * NEXT_PUBLIC_SITE_URL) — never a placeholder.
 *
 * Two properties are deliberately ABSENT, because emitting them would mean
 * inventing facts (AGENTS §2.4) — the same rule as the Product node omitting
 * `price` for price-on-request pieces and omitting `lastModified`:
 *
 * - `openingHours`: `site_settings.hours` is free text ("8:30am-5:30pm") with
 *   no day-of-week, and schema.org's openingHours needs day codes. Asserting
 *   a day range would fabricate the days.
 * - `sameAs`: the `SiteSettings` contract has no social-links field yet, and
 *   `siteConfig.socials` still holds `[FACEBOOK URL HERE]` placeholders.
 *
 * Both are logged for the owner/backend in docs/TASKS.md.
 */
function buildLocalBusinessJsonLd(settings: SiteSettings | null) {
  const streetAddress = settings?.address?.trim() || null;
  const telephone = settings?.phone?.trim() || null;

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: siteConfig.name,
    url: SITE_BASE_URL,
    image: `${SITE_BASE_URL}/brand/foshan_logo_mark_transparent.png`,
    logo: `${SITE_BASE_URL}/brand/foshan_logo_mark_transparent.png`,
    // A missing property is always safer than a placeholder one.
    ...(telephone ? { telephone } : {}),
    ...(streetAddress
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress,
            // Mombasa, Kenya is the documented founding city (DESIGN §1a) and
            // the value already used by the Organization node in the root
            // layout — not an invented locality.
            addressLocality: "Mombasa",
            addressCountry: "KE",
          },
        }
      : {}),
  };
}

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const productNames = await getProductNames();
  const localBusinessJsonLd = buildLocalBusinessJsonLd(settings);

  return (
    <main>
      {/* Serialized with `<` escaped so no settings value can break out of the
          script element (AGENTS §13 — sanitized before innerHTML). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusinessJsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
