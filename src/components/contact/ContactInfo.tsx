/**
 * Contact showroom details — Stitch export (project 5487036220347946674, screen
 * dd947c6e346f4112b7d618349a8172f2): hairline-divided details list (with Lucide
 * icons per owner direction 2026-12-14), a full-width "Chat on WhatsApp" CTA and
 * the 4:3 map block with "Get directions".
 *
 * Phase 5.1 (owner directive): the decorative map image is replaced with a
 * responsive OpenStreetMap embed (no API key). The map stays city-level —
 * Mombasa, Kenya, the documented founding city (DESIGN.md §1a) — with NO
 * invented pin; the caption shows the saved site_settings address (Phase 7.1),
 * falling back to the src/config/site.ts placeholder when empty.
 *
 * Phase 3.2 (owner wiring): values come from the site_settings row passed as
 * a prop (server-side fetch); src/config/site.ts remains the client fallback
 * (DESIGN.md §11 placeholders until the owner supplies real business values,
 * Phase 3.3). The WhatsApp href keeps the pre-filled message and digit-strip
 * from WhatsAppButton.tsx.
 */

import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn, formatWhatsAppNumber } from "@/lib/utils";
import type { SiteSettings } from "@/features/settings/types";

const ENQUIRY_MESSAGE = "Hello, I would like to make an enquiry about your furniture.";

export function ContactInfo({ settings }: { settings?: SiteSettings | null }) {
  const details = [
    { icon: MapPin, label: "Showroom address", value: settings?.address || siteConfig.contact.address },
    { icon: Phone, label: "Phone", value: settings?.phone || siteConfig.contact.phone },
    { icon: Mail, label: "Email", value: settings?.email || siteConfig.contact.email },
    { icon: Clock, label: "Opening hours", value: settings?.hours || siteConfig.contact.hours },
  ] as const;

  const phoneNumber = formatWhatsAppNumber(
    settings?.whatsapp || siteConfig.contact.whatsapp,
  );
  const whatsappHref = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(ENQUIRY_MESSAGE)}`;

  return (
    <div className="space-y-8">
      <div className="divide-y divide-border border-y border-border">
        {details.map((detail) => (
          <div key={detail.label} className="flex flex-col gap-1 py-5">
            <div className="flex items-center gap-2">
              <detail.icon aria-hidden="true" className="size-5 text-primary" strokeWidth={1.5} />
              <span className="text-xs font-medium uppercase tracking-label text-muted-foreground">
                {detail.label}
              </span>
            </div>
            <p className="text-base text-foreground">{detail.value}</p>
          </div>
        ))}
      </div>

      <Link
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants(),
          "min-h-11 w-full gap-2.5 px-6 text-xs font-medium uppercase tracking-label",
        )}
      >
        <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
        Chat on WhatsApp
      </Link>

      <div className="space-y-3">
        {/* Responsive OpenStreetMap embed (no API key) — city-level Mombasa, the
            documented founding city (DESIGN.md §1a). No invented showroom pin;
            the caption shows the saved showroom address with the siteConfig
            placeholder fallback (Phase 7.1). */}
        <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-secondary">
          <iframe
            title="OpenStreetMap showing Mombasa, Kenya"
            src="https://www.openstreetmap.org/export/embed.html?bbox=39.60%2C-4.10%2C39.75%2C-3.98&layer=mapnik"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">
            Mombasa, Kenya — {settings?.address || siteConfig.contact.address}
          </span>
          <a
            href="https://www.openstreetmap.org/#map=13/-4.0435/39.6682"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-xs font-medium uppercase tracking-label text-foreground transition-colors hover:text-primary"
          >
            Get directions
            <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </div>
  );
}
