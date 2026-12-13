import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";

/**
 * Home showroom and contact strip — DESIGN.md §8 ("showroom and contact
 * strip"). Values come from siteConfig.contact and are still the DESIGN.md §11
 * bracketed placeholders; the layout mirrors the footer's plain-text contact
 * block (no tel:/mailto: links while the values are placeholders). Labels use
 * the DESIGN.md §4 small uppercase pattern.
 */

const contactItems = [
  { label: "Address", value: siteConfig.contact.address },
  { label: "Phone", value: siteConfig.contact.phone },
  { label: "Email", value: siteConfig.contact.email },
  { label: "Opening hours", value: siteConfig.contact.hours },
] as const;

export function ContactStrip() {
  return (
    <section className="border-t border-border bg-background">
      <div className="mx-auto max-w-content px-6 py-16 md:py-24 lg:py-32">
        <FadeRise>
          <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
            Showroom and contact
          </h2>
          <dl className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {contactItems.map((item) => (
              <div key={item.label}>
                <dt className="text-xs font-medium uppercase tracking-label text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="mt-2 text-sm leading-5 text-foreground">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </FadeRise>
      </div>
    </section>
  );
}
