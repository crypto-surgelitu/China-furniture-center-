import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { siteConfig } from "@/config/site";

/** Top-level categories only — derived from the shared nav config, never hard-coded. */
const categories = siteConfig.navLinks.filter((link) => link.href.startsWith("/collections"));

const currentYear = new Date().getFullYear();

/**
 * Shared public footer — DESIGN.md §5 and §5a: warm stone background, logo
 * top-left, contact details, categories, hours, social links, small legal row.
 * The floating WhatsApp button clears this footer through its bottom padding.
 */
export function Footer() {
  return (
    <footer className="border-t border-border bg-secondary text-foreground">
      <div className="mx-auto max-w-content px-4 pt-16 pb-24 md:px-6 md:pt-24 md:pb-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-block">
              <Image
                src="/brand/foshan_logo_mark_transparent.png"
                alt="Foshan Furniture Industry Limited"
                width={492}
                height={491}
                className="h-10 w-auto object-contain lg:h-12"
              />
            </Link>
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-foreground">
              {siteConfig.companyProfile}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-medium uppercase tracking-label text-foreground">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                <span>{siteConfig.contact.address}</span>
              </li>
              <li className="flex gap-3">
                <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                <span>{siteConfig.contact.phone}</span>
              </li>
              <li className="flex gap-3">
                <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                <span>{siteConfig.contact.email}</span>
              </li>
            </ul>
          </div>

          <nav aria-label="Categories">
            <h2 className="text-xs font-medium uppercase tracking-label text-foreground">Categories</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {categories.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-brand-red"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-medium uppercase tracking-label text-foreground">
              Opening hours
            </h2>
            <p className="mt-4 flex gap-3 text-sm">
              <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
              <span>{siteConfig.contact.hours}</span>
            </p>

            <h2 className="mt-8 text-xs font-medium uppercase tracking-label text-foreground">Social</h2>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm">
              <li>
                <a
                  href={siteConfig.socials.facebook}
                  className="transition-colors hover:text-brand-red"
                >
                  Facebook
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.socials.instagram}
                  className="transition-colors hover:text-brand-red"
                >
                  Instagram
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-6 text-xs text-foreground">
          <p>
            © {currentYear} {siteConfig.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
