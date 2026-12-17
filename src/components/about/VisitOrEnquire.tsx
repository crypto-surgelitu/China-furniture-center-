import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";

/**
 * About "Visit or enquire" strip — Stitch export (screen
 * 7a03ca09a73c4707b00e1a3c8e92be62): intro copy beside the contact details.
 * Values come from siteConfig.contact (currently the DESIGN.md §11 bracketed
 * placeholders), mirroring the Home contact strip so both stay data-driven.
 */

const contactItems = [
  { label: "Address", value: siteConfig.contact.address },
  { label: "Opening hours", value: siteConfig.contact.hours },
  { label: "Phone", value: siteConfig.contact.phone },
  { label: "Email", value: siteConfig.contact.email },
] as const;

export function VisitOrEnquire() {
  return (
    <section id="contact-strip" className="border-t border-border bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="border border-border bg-background p-8 md:p-12">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <p className="text-xs font-medium uppercase tracking-label text-primary">
                  Showroom &amp; concierge
                </p>
                {/* Phase 5.1: section heading slides in gently (DESIGN.md §6). */}
                <FadeRise x={-24}>
                  <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                    Visit or enquire
                  </h2>
                </FadeRise>
                <p className="text-base text-muted-foreground">
                  Speak with our team for residential, office, or hospitality
                  enquiries.
                </p>
              </div>
              <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
                {contactItems.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <dt className="text-xs font-medium uppercase tracking-label text-foreground">
                      {item.label}
                    </dt>
                    <dd className="text-sm leading-5 text-muted-foreground">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
