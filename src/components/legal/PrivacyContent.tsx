import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";

/**
 * Privacy Policy content — Stitch export (project 5487036220347946674,
 * screen 68acc639f59a46cb9595e851592a8bbf): a page-header band ("Legal"
 * eyebrow, headline, last-updated line) followed by the export's two-column
 * editorial layout — a sticky left table of contents and six numbered clauses
 * in the right column, each an h2 with hairline dividers, closing with the
 * export's warm-stone "Showroom Privacy Contact" box.
 *
 * Mirrors TermsContent.tsx (owner: "matching TermsContent.tsx pattern
 * exactly") with this export's own differences: an intro paragraph before
 * clause 1, a border-t on EVERY clause (the intro precedes clause 1), and no
 * active-TOC state — the export ships no scroll-spy script, so all links are
 * charcoal with a brand-red hover (no clause-1 highlight to mirror). Clause
 * bodies render the export's verbatim placeholder
 * [PRIVACY POLICY CONTENT HERE] (DESIGN.md §11); the export's date field uses
 * the owner's [EFFECTIVE DATE HERE] placeholder (task instruction 2026-12-15).
 * Taupe-on-stone labels in the contact box map to text-foreground (4.46:1
 * recorded WCAG AA precedent, docs/TASKS.md §7); body copy uses
 * text-foreground (5.18:1 taupe-on-ivory would pass but the export marks
 * intro/body in charcoal — export-literal).
 *
 * Phase 3.4 (owner wiring): the contact box reads the public site_settings
 * row (async server component, same pattern as Footer) with
 * src/config/site.ts as the fallback — the export's [EMAIL HERE]/[PHONE HERE]/
 * [ADDRESS HERE] spans now render real settings values (the DESIGN.md §11
 * placeholders persist in the seed until the owner supplies business
 * details). Clause bodies and the date stay owner copy (DESIGN.md §11).
 */

const clauses = [
  { id: "information-we-collect", title: "1. Information We Collect" },
  { id: "how-we-use-enquiries", title: "2. How We Use Your Enquiries" },
  { id: "whatsapp-messaging", title: "3. WhatsApp & Third-Party Messaging" },
  { id: "data-retention-security", title: "4. Data Retention & Security" },
  { id: "your-rights", title: "5. Your Rights" },
  { id: "contact-us", title: "6. Contact Us" },
] as const;

export async function PrivacyContent() {
  const settings = await getSiteSettings();

  return (
    <>
      {/* Page header band — export: bg-ivory + bottom hairline (tokens only). */}
      <section className="border-b border-border bg-background">
        <FadeRise>
          <div className="mx-auto max-w-content px-6 py-16 md:py-24">
            <p className="mb-4 text-xs font-medium uppercase tracking-label text-muted-foreground">
              Legal
            </p>
            <h1 className="mb-4 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
              Privacy Policy
            </h1>
            <p className="text-base text-muted-foreground">
              Last updated: [EFFECTIVE DATE HERE]
            </p>
          </div>
        </FadeRise>
      </section>

      {/* Two-column editorial layout — sticky TOC + intro + numbered clauses. */}
      <section className="bg-background">
        <FadeRise>
          <div className="mx-auto max-w-content px-6 py-16 md:py-24">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-6">
              <aside className="lg:col-span-3">
                <div className="lg:sticky lg:top-28">
                  <p className="mb-5 text-xs font-medium uppercase tracking-label text-muted-foreground">
                    Contents
                  </p>
                  <nav
                    aria-label="Table of Contents"
                    className="flex flex-col border-l border-border"
                  >
                    {clauses.map((clause) => (
                      <a
                        key={clause.id}
                        href={`#${clause.id}`}
                        className="-ml-px flex min-h-11 items-center border-l-2 border-transparent py-2 pl-4 text-sm text-foreground transition-colors duration-200 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {clause.title}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>

              {/* The privacy document body is the self-contained composition →
                  <article>; clauses stay <section>s (TermsContent pattern). */}
              <article className="space-y-12 lg:col-span-8 lg:col-start-5">
                <p className="text-lg leading-relaxed text-foreground">
                  [PRIVACY POLICY CONTENT HERE]
                </p>

                {clauses.map((clause) => (
                  <section
                    key={clause.id}
                    id={clause.id}
                    className="scroll-mt-24 border-t border-border pt-10"
                  >
                    <h2 className="mb-4 font-heading text-2xl tracking-tight text-foreground">
                      {clause.title}
                    </h2>
                    <div className="space-y-4 text-base leading-relaxed text-foreground">
                      <p>[PRIVACY POLICY CONTENT HERE]</p>
                    </div>

                    {/* Export's warm-stone contact box (clause 6 only). */}
                    {clause.id === "contact-us" && (
                      <div className="mt-8 rounded-lg border border-border bg-secondary p-6 md:p-8">
                        <p className="mb-4 text-xs font-medium uppercase tracking-label text-foreground">
                          Showroom Privacy Contact
                        </p>
                        <div className="grid grid-cols-1 gap-6 text-sm sm:grid-cols-3">
                          <div>
                            {/* Taupe labels on stone = 4.46:1 → text-foreground
                                (recorded AA precedent, footer/ContactHero). */}
                            <span className="mb-1 block text-foreground">
                              Email
                            </span>
                            <span>
                              {settings?.email || siteConfig.contact.email}
                            </span>
                          </div>
                          <div>
                            <span className="mb-1 block text-foreground">
                              Phone
                            </span>
                            <span>
                              {settings?.phone || siteConfig.contact.phone}
                            </span>
                          </div>
                          <div>
                            <span className="mb-1 block text-foreground">
                              Address
                            </span>
                            <span>
                              {settings?.address || siteConfig.contact.address}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                ))}
              </article>
            </div>
          </div>
        </FadeRise>
      </section>
    </>
  );
}
