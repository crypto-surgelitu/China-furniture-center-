import Image from "next/image";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";

/**
 * Shared public footer — DESIGN.md §5 and §5a. Four-column structure, link
 * placement and hover states match the approved Stitch Home export (screen
 * 0ee4ba0ff813468aa291b1e3d02ebdaa). Taupe on stone fails WCAG AA (4.46:1),
 * so text uses text-foreground pending the token decision in docs/TASKS.md §7.
 * The legal row keeps 80px bottom padding so the floating WhatsApp button
 * never covers the social links (DESIGN.md §5).
 *
 * Phase 3.2 (owner wiring): the Contact column reads the public site_settings
 * row server-side (this is a server component); src/config/site.ts stays the
 * client fallback. Values are still the DESIGN.md §11 placeholders until the
 * owner supplies real business details (Phase 3.3).
 */

// "All Furniture" comes from the Stitch export; its route is screen 2 in docs/TASKS.md §2.
const categoryLinks = [
  { label: "All Furniture", href: "/collections" },
  ...siteConfig.navLinks.filter((link) => link.href.startsWith("/collections")),
];
const companyLinks = siteConfig.navLinks.filter(
  (link) => !link.href.startsWith("/collections"),
);

const columnHeading = "text-xs font-medium uppercase tracking-label text-foreground";

export async function Footer() {
  const settings = await getSiteSettings();
  return (
    <footer className="w-full border-t border-border bg-secondary text-foreground">
      {/* Phase 5.1: four columns aligned on one top edge, generous rhythm on
          every breakpoint (mobile stacks with a 48px gap). */}
      <div className="mx-auto grid max-w-content grid-cols-1 items-start gap-12 px-6 py-16 md:grid-cols-4 md:gap-10 md:py-20 lg:gap-14">
        <div className="flex flex-col gap-6 md:max-w-xs">
          <Link href="/" className="inline-block">
            <Image
              src="/brand/foshan_logo_mark_transparent.png"
              alt="Foshan Furniture Industry Limited"
              width={492}
              height={491}
              className="h-12 w-auto object-contain"
            />
          </Link>
          <p className="text-sm leading-7">{siteConfig.companyProfile}</p>
        </div>

        <div className="flex flex-col gap-5">
          <h2 className={columnHeading}>Categories</h2>
          <ul className="flex flex-col gap-3 text-sm">
            {categoryLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center transition-colors duration-300 hover:text-brand-red"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-5">
          <h2 className={columnHeading}>Company</h2>
          <ul className="flex flex-col gap-3 text-sm">
            {companyLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center transition-colors duration-300 hover:text-brand-red"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-5">
          <h2 className={columnHeading}>Contact</h2>
          <address className="flex flex-col gap-3 text-sm not-italic">
            <p>{settings?.address || siteConfig.contact.address}</p>
            <p>{settings?.phone || siteConfig.contact.phone}</p>
            <p>{settings?.email || siteConfig.contact.email}</p>
            <p>{settings?.hours || siteConfig.contact.hours}</p>
          </address>
        </div>
      </div>

      {/* Phase 5.1: pb-24 keeps this row clear of the floating WhatsApp button
          (56px + margin, bottom-right) at every width, and the row itself is
          laid out for luxury alignment — legal left, social right. */}
      <div className="mx-auto max-w-content border-t border-border px-6 pt-8 pb-24">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm sm:justify-start">
            <p>&copy; {siteConfig.name}</p>
            {/* 44px hit area + full-opacity focus ring (established pattern);
                replaces the dead #privacy anchor — resolves the recorded
                auditor HIGH-4 (Terms QA) once /privacy ships. */}
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center transition-colors duration-300 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              Privacy Policy
            </Link>
            {/* 44px hit area + full-opacity focus ring (established pattern);
                replaces the dead #terms anchor — TASKS §7 legal-row record. */}
            <Link
              href="/terms"
              className="inline-flex min-h-11 items-center transition-colors duration-300 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              Terms and Conditions
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={siteConfig.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="inline-flex min-h-11 min-w-11 items-center justify-center transition-all duration-300 ease-in-out hover:text-brand-red motion-reduce:transition-none motion-safe:hover:scale-110"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href={siteConfig.socials.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex min-h-11 min-w-11 items-center justify-center transition-all duration-300 ease-in-out hover:text-brand-red motion-reduce:transition-none motion-safe:hover:scale-110"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
