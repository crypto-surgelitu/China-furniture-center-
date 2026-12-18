import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";

/**
 * Privacy Policy content — Stitch export layout (project 5487036220347946674,
 * screen 68acc639f59a46cb9595e851592a8bbf): a page-header band ("Legal"
 * eyebrow, headline, last-updated line) followed by the two-column editorial
 * layout — a sticky left table of contents, an intro and six numbered clauses
 * in the right column, each an h2 with hairline dividers, closing with the
 * warm-stone "Showroom Privacy Contact" box.
 *
 * Phase 5.3b (owner writing task): the export's [PRIVACY POLICY CONTENT HERE]
 * placeholders are replaced with real, protective copy for Foshan Furniture
 * Industry Limited (Mombasa, Kenya), referencing the Kenya Data Protection
 * Act, 2019 and the ODPC by name only. Every fact is verified against the
 * codebase: the enquiry form's exact fields (name, phone, optional email,
 * optional interest, optional product of interest, message, a required consent
 * checkbox and a hidden anti-spam field), no customer accounts/cart/payments
 * or card data, no third-party analytics, advertising or tracking cookies,
 * user-initiated WhatsApp links, and staff-only session cookies for internal
 * systems.
 *
 * Phase 5.3d (owner security directive): every technology and vendor name is
 * removed from the public copy — platform, database, authentication and
 * hosting vendors are unnamed, the email provider is described by role only
 * ("a transactional email service provider"), and internal systems are
 * described generically so the policy does not leak the tech stack.
 *
 * ANTI-HALLUCINATION: no contact details invented — the contact box reads
 * site_settings (getSiteSettings) with src/config/site.ts placeholders; the
 * company registration number is unknown, so that clause is omitted from the
 * intro entirely rather than filled (no number may be invented, AGENTS.md
 * §2); no statute section numbers. Effective date set by the owner brief
 * (Phase 11b): December 18, 2026. Taupe-on-stone labels in the contact box map to text-foreground
 * (4.46:1 recorded WCAG AA precedent, docs/TASKS.md §7); body copy uses
 * text-foreground (export-literal).
 */

type Clause = {
  id: string;
  title: string;
  body: string[];
};

const intro = [
  "This Privacy Policy explains how Foshan Furniture Industry Limited (“we”, “us”) of Mombasa, Kenya handles your personal information when you browse this website or contact us. We process personal data in accordance with the Kenya Data Protection Act, 2019.",
];

const clauses: readonly Clause[] = [
  {
    id: "information-we-collect",
    title: "1. Information We Collect",
    body: [
      "Enquiry form. When you send an enquiry we collect your name, phone number, email address (optional), the product or range you are interested in (optional), and the message you write to us. The form also asks for your agreement that we may contact you about the enquiry.",
      "Internal staff systems. Access to internal management systems is restricted to authorised personnel and secured via industry-standard authentication protocols. No public user accounts are created or stored.",
      "What we do not collect. This website has no customer accounts, no shopping cart and no payments, so we never collect card or bank details. We use no third-party analytics, advertising or tracking cookies.",
    ],
  },
  {
    id: "how-we-use-enquiries",
    title: "2. How We Use Your Enquiries",
    body: [
      "We use the information you send only to respond to your enquiry — for example to answer questions, prepare a quotation or arrange a showroom visit — and to manage our catalogue and business operations.",
      "We do not sell or rent personal data and we do not use it for marketing lists. We may review enquiry volumes and messages in aggregate to improve our service, without building individual profiles.",
    ],
  },
  {
    id: "whatsapp-messaging",
    title: "3. WhatsApp & Third-Party Messaging",
    body: [
      "If you choose to contact us through the WhatsApp buttons on this website, you leave our website and your message is handled by WhatsApp under its own privacy policy. We receive and keep the message you send us as we would any other enquiry.",
      "A small number of service providers process data on our behalf in order to run this website: a hosting and database provider that stores enquiry and catalogue data, and a transactional email service provider that delivers messages such as enquiry confirmations. No third-party analytics or advertising services are used.",
    ],
  },
  {
    id: "data-retention-security",
    title: "4. Data Retention & Security",
    body: [
      "We keep enquiry records until your enquiry is resolved or closed, and we remove your personal details on request (see Your Rights). Staff login credentials are kept until the staff account is removed.",
      "Access to enquiry and staff data is restricted to authorised staff. Our systems are protected by industry-standard access controls and authentication, enquiry submissions are rate-limited against abuse, and data is transmitted over encrypted connections.",
    ],
  },
  {
    id: "your-rights",
    title: "5. Your Rights",
    body: [
      "Under the Kenya Data Protection Act, 2019 you have the right to access the personal data we hold about you, to have inaccurate data corrected, to have your data deleted, and to object to or restrict how we use it.",
      "To exercise any of these rights, contact us using the details in the box below or through the enquiry form on our Contact page. If you are not satisfied with how we handle your data, you may lodge a complaint with the Office of the Data Protection Commissioner (ODPC).",
    ],
  },
  {
    id: "contact-us",
    title: "6. Contact Us",
    body: [
      "Questions about this policy or about your personal data can be sent to our showroom team using the contact details below — [contact details supplied via admin Settings] — or through the enquiry form on our Contact page.",
    ],
  },
];

export async function PrivacyContent() {
  const settings = await getSiteSettings();

  return (
    <>
      {/* Page-header band — export: bg-ivory + bottom hairline (tokens only). */}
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
              Last updated: December 18, 2026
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
                  <article>; clauses stay <section>s (TermsContent pattern).
                  max-w-prose keeps the legal copy at a readable measure
                  (Phase 5.3b style rule). */}
              <article className="max-w-prose space-y-12 lg:col-span-8 lg:col-start-5">
                <div className="space-y-4 text-lg leading-relaxed text-foreground">
                  {intro.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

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
                      {clause.body.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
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
