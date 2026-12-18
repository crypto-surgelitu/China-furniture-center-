import Image from "next/image";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";

/**
 * Shared public footer — rebuilt to the Stitch Home export footer (project
 * 5487036220347946674, screen 0ee4ba0ff813468aa291b1e3d02ebdaa): warm stone
 * band, top hairline, 4-column grid (brand mark + short profile | Categories |
 * Company | Contact) with label-sm uppercase headings and body-sm links that
 * shift to brand red, then a hairline legal row (© + Privacy + Terms, social
 * icons right).
 *
 * Deviations from the export, all standing laws:
 * - Taupe body copy on warm stone is 4.46:1 (below WCAG AA) — text uses
 *   text-foreground on stone (docs/TASKS.md §7 token decision).
 * - Links keep the 44px minimum tap height (export rows are 32px).
 * - The legal row keeps 96px bottom padding so the floating WhatsApp button
 *   never covers the social icons (DESIGN.md §5).
 * - The logo keeps `w-auto object-contain` (brand law), not the export's
 *   rounded-square crop.
 * - The mobile stack keeps the Phase 9.4 compact rhythm (gap-6; the earlier
 *   Phase 5.2 gap-12 and Phase 8.1 gap-8 directives are superseded by the
 *   owner's spacing pass).
 *
 * Phase 3.2 (owner wiring): the Contact column reads the public site_settings
 * row server-side (this is a server component); src/config/site.ts stays the
 * client fallback. Values are still the DESIGN.md §11 placeholders until the
 * owner supplies real business details.
 */

// "All Furniture" comes from the Stitch export; its route is screen 2 in docs/TASKS.md §2.
const categoryLinks = [
  { label: "All Furniture", href: "/collections" },
  ...siteConfig.navLinks.filter((link) => link.href.startsWith("/collections")),
];
const companyLinks = siteConfig.navLinks.filter(
  (link) => !link.href.startsWith("/collections"),
);

const columnHeading =
  "font-body text-label-sm uppercase tracking-label text-foreground";
const columnLink =
  "inline-flex min-h-11 items-center font-body text-body-sm text-foreground transition-colors duration-300 hover:text-brand-red";

export async function Footer() {
  const settings = await getSiteSettings();
  return (
    <footer className="w-full border-t border-border bg-secondary text-foreground">
      {/* Phase 9.4 (owner: "weird spaces"): column/stack gap 32→24px
          (gap-6), section padding tightened to pt-8/pb-6 so the legal row
          sits closer to the columns above it. */}
      <div className="mx-auto grid max-w-content grid-cols-1 gap-6 px-6 pt-8 pb-6 md:grid-cols-4">
        <div className="space-y-4">
          <Link href="/" className="inline-block">
            <Image
              src="/brand/foshan_logo_mark_transparent.png"
              alt="Foshan Furniture Industry Limited"
              width={492}
              height={491}
              sizes="48px"
              className="h-12 w-auto object-contain"
            />
          </Link>
          <p className="font-body text-body-sm leading-7">
            {siteConfig.footerProfile}
          </p>
        </div>

        <div className="space-y-4">
          <h2 className={columnHeading}>Categories</h2>
          <ul className="space-y-1">
            {categoryLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={columnLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className={columnHeading}>Company</h2>
          <ul className="space-y-1">
            {companyLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={columnLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className={columnHeading}>Contact</h2>
          {/* break-words: the real email is an unbreakable token that
              overflowed the 4-col grid at the md breakpoint (Phase 9.4 —
              5px page scroll at 768px). */}
          <address className="space-y-2 font-body text-body-sm break-words not-italic">
            <p>{settings?.address || siteConfig.contact.address}</p>
            <p>{settings?.phone || siteConfig.contact.phone}</p>
            <p>{settings?.email || siteConfig.contact.email}</p>
            <p>{settings?.hours || siteConfig.contact.hours}</p>
          </address>
        </div>
      </div>

      {/* Legal row: hairline top rule (export) + 96px bottom clearance so the
          floating WhatsApp button never covers the social icons (DESIGN.md §5).
          Phase 9.4 (owner spacing pass): pt-4 under the rule (was pt-6) and
          gap-x-6 between the legal items; the pb-24 float clearance is
          deliberately untouched. */}
      <div className="mx-auto max-w-content border-t border-border px-6 pt-4 pb-24">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-body text-body-sm sm:justify-start">
            {/* Full-width on mobile so Privacy + Terms pair on one line. */}
            <p className="w-full text-center sm:w-auto sm:text-left">
              © {siteConfig.name}
            </p>
            {/* 44px hit areas + full-opacity focus rings (established pattern). */}
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center transition-colors duration-300 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-11 items-center transition-colors duration-300 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              Terms
            </Link>
          </div>
          <div className="flex items-center gap-5">
            {/* TODO: Add real social URLs before launch */}
            <a
              href="#"
              aria-disabled="true"
              tabIndex={-1}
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
            {/* TODO: Add real social URLs before launch */}
            <a
              href="#"
              aria-disabled="true"
              tabIndex={-1}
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
            {/* TODO: Add real social URLs before launch */}
            <a
              href="#"
              aria-disabled="true"
              tabIndex={-1}
              aria-label="LinkedIn"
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
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect width="4" height="12" x="2" y="9" />
                <circle cx="4" cy="4" r="2" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
