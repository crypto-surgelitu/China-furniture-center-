import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { FadeRise } from "@/components/home/fade-rise";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn, formatWhatsAppNumber } from "@/lib/utils";
import { getSiteSettings } from "@/features/settings/queries";

/**
 * Home showroom and contact strip — rebuilt to the Stitch Home export (screen
 * 0ee4ba0ff813468aa291b1e3d02ebdaa): a 5/7 split on ivory — "Visit or Enquire"
 * eyebrow, headline-lg "Mombasa Showroom", body-md copy and the two CTAs
 * (brand-red "Enquire on WhatsApp", outline "Send an enquiry") beside a 2×2
 * hairline contact grid (Address, Opening Hours, Phone, Email).
 *
 * Phase 3.2 (owner wiring): values come from the public site_settings row
 * (server-side fetch); src/config/site.ts stays the client fallback. The
 * values remain the DESIGN.md §11 placeholders until the owner supplies real
 * business details — placeholders are content, not design.
 *
 * Deviations: the WhatsApp CTA renders only when a number with digits exists
 * (established recipient-less-link rule; the export always shows it), and
 * "Send an enquiry" routes to the enquiry form (/contact#enquiry-form) instead
 * of the export's mailto.
 */

export async function ContactStrip() {
  const settings = await getSiteSettings();

  const contactItems = [
    { label: "Address", value: settings?.address || siteConfig.contact.address },
    {
      label: "Opening Hours",
      value: settings?.hours || siteConfig.contact.hours,
    },
    { label: "Phone", value: settings?.phone || siteConfig.contact.phone },
    { label: "Email", value: settings?.email || siteConfig.contact.email },
  ] as const;

  const digits = formatWhatsAppNumber(
    settings?.whatsapp || siteConfig.contact.whatsapp,
  );
  const whatsappHref =
    digits.length > 0
      ? `https://wa.me/${digits}?text=${encodeURIComponent(
          "Hello, I would like to make an enquiry about your furniture.",
        )}`
      : null;

  return (
    <section id="contact" className="bg-background">
      <div className="mx-auto max-w-content px-6 py-20 md:py-28">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <FadeRise>
              <p className="mb-3 font-body text-label-sm uppercase tracking-label text-taupe">
                Visit or Enquire
              </p>
              <h2 className="mb-4 font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                Mombasa Showroom
              </h2>
              <p className="mb-8 font-body text-body-md text-taupe">
                Speak directly with our showroom specialists for pricing, custom
                dimensions, or trade enquiries.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {whatsappHref !== null ? (
                  <Link
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants(),
                      "min-h-11 gap-2.5 px-6 py-3 font-body text-label-md tracking-label",
                    )}
                  >
                    <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
                    Enquire on WhatsApp
                  </Link>
                ) : null}
                <Link
                  href="/contact#enquiry-form"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-11 border-foreground px-6 py-3 font-body text-label-md tracking-label text-foreground hover:border-foreground hover:bg-foreground hover:text-background",
                  )}
                >
                  Send an enquiry
                </Link>
              </div>
            </FadeRise>
          </div>

          {/* 2×2 hairline contact grid (export). */}
          <div className="lg:col-span-7">
            <FadeRise delay={0.12}>
              <dl className="grid grid-cols-1 border-t border-l border-border sm:grid-cols-2">
                {contactItems.map((item) => (
                  <div key={item.label} className="border-r border-b border-border p-6">
                    <dt className="mb-2 font-body text-label-sm uppercase tracking-label text-taupe">
                      {item.label}
                    </dt>
                    <dd className="font-body text-body-md text-foreground">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </FadeRise>
          </div>
        </div>
      </div>
    </section>
  );
}
