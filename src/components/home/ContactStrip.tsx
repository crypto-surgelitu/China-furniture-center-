import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";

/**
 * Home showroom and contact strip — DESIGN.md §8 ("showroom and contact
 * strip").
 *
 * Phase 3.2 (owner wiring): values come from the public site_settings row
 * (server-side fetch); src/config/site.ts stays the client fallback. Values
 * remain the DESIGN.md §11 placeholders until the owner supplies real
 * business details (Phase 3.3). Labels use the DESIGN.md §4 small uppercase
 * pattern.
 */

export async function ContactStrip() {
  const settings = await getSiteSettings();

  const contactItems = [
    { label: "Address", value: settings?.address || siteConfig.contact.address },
    { label: "Phone", value: settings?.phone || siteConfig.contact.phone },
    { label: "Email", value: settings?.email || siteConfig.contact.email },
    { label: "Opening hours", value: settings?.hours || siteConfig.contact.hours },
  ] as const;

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
