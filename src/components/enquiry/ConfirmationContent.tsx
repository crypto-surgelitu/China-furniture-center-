import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";

import { FadeRise } from "@/components/home/fade-rise";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Enquiry confirmation content — Stitch export (project 5487036220347946674,
 * screen 9a8068c85e124fe5a3f3a793b9da5d49): centred success mark (the export's
 * bordered circle + check glyph, rendered with Lucide per DESIGN.md §6 — the
 * screen has no icon image), the export's headline and supporting line, and the
 * export's two CTAs with REAL destinations (owner direction 2026-12-14):
 * "Continue browsing" → /collections (outline) and "Chat on WhatsApp" → the
 * wa.me link using the SAME digit-strip logic as WhatsAppButton.tsx (reads
 * NEXT_PUBLIC_WHATSAPP_NUMBER via siteConfig.contact.whatsapp, falls back to the
 * placeholder) with the owner's follow-up pre-filled message. Static page — no
 * backend logic or form submission (owner instruction).
 */

const FOLLOW_UP_MESSAGE =
  "Hi, I just submitted an enquiry and would like to follow up.";

export function ConfirmationContent() {
  const phoneNumber = siteConfig.contact.whatsapp.replace(/[^0-9]/g, "");
  const whatsappHref = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(FOLLOW_UP_MESSAGE)}`;

  return (
    <section>
      <FadeRise>
        <div className="mx-auto flex max-w-content flex-col items-center px-6 py-24 text-center md:py-32">
          <div className="mb-8 flex size-12 items-center justify-center rounded-full border border-primary">
            <Check aria-hidden="true" className="size-5 text-primary" strokeWidth={1.5} />
          </div>
          <h1 className="mx-auto mb-4 max-w-xl font-heading text-4xl tracking-tight text-foreground md:text-6xl">
            Thank you, we have received your enquiry
          </h1>
          <p className="mx-auto mb-10 max-w-md text-lg text-muted-foreground">
            Our team will get back to you shortly
          </p>
          <div className="flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row">
            <Link
              href="/collections"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 w-full border-foreground px-7 text-xs font-medium uppercase tracking-label text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground sm:w-auto",
              )}
            >
              Continue browsing
            </Link>
            <Link
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants(),
                "min-h-11 w-full gap-2.5 px-7 text-xs font-medium uppercase tracking-label sm:w-auto",
              )}
            >
              <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Chat on WhatsApp
            </Link>
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
