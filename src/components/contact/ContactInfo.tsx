import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Contact showroom details — Stitch export (project 5487036220347946674, screen
 * dd947c6e346f4112b7d618349a8172f2): hairline-divided details list (with Lucide
 * icons per owner direction 2026-12-14), a full-width "Chat on WhatsApp" CTA and
 * the 4:3 map placeholder with the export's [MAP HERE] caption + "Get directions".
 * Values come from siteConfig.contact (currently the DESIGN.md §11 bracketed
 * placeholders; plain text like the Home/About contact strips — they become
 * tel:/mailto: links once Phase 3 settings supply real values). The WhatsApp href
 * uses the same pre-filled message and digit-strip as WhatsAppButton.tsx.
 * The map alt is the owner's neutral wording (2026-12-14) — the export's alt
 * asserted a Foshan, China location, which contradicts DESIGN.md §1a (Mombasa).
 */

const ENQUIRY_MESSAGE = "Hello, I would like to make an enquiry about your furniture.";

const details = [
  { icon: MapPin, label: "Showroom address", value: siteConfig.contact.address },
  { icon: Phone, label: "Phone", value: siteConfig.contact.phone },
  { icon: Mail, label: "Email", value: siteConfig.contact.email },
  { icon: Clock, label: "Opening hours", value: siteConfig.contact.hours },
] as const;

export function ContactInfo() {
  const phoneNumber = siteConfig.contact.whatsapp.replace(/[^0-9]/g, "");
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
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-secondary">
          <Image
            src="/images/contact-map.webp"
            alt="Decorative map illustration of showroom location"
            fill
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">[MAP HERE]</span>
          <a
            href="#"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium uppercase tracking-label text-foreground transition-colors hover:text-primary"
          >
            Get directions
            <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </div>
  );
}
