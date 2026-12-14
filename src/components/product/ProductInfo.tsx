import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle, Truck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Product summary — Stitch export (project 5487036220347946674, screen
 * f2f1022b58004413b1ab39a68cff7c50): full-width breadcrumb, then the export's
 * 12-column split (7-col gallery left via `children`, 5-col sticky summary
 * right; stacked on mobile). The summary carries the category label, product
 * title, price with struck-through old price, availability row, the CTAs and
 * the delivery note.
 *
 * CTAs (owner 2026-12-14): primary "Enquire on WhatsApp" using the exact
 * digit-strip logic of WhatsAppButton.tsx (siteConfig.contact.whatsapp ←
 * NEXT_PUBLIC_WHATSAPP_NUMBER with placeholder fallback) and the owner's
 * pre-filled message, plus the secondary "Send an enquiry" link to
 * /contact#enquiry-form (the anchor already on the Contact form container).
 * Both are min-h-11 (44px) with focus-visible rings. Visual-only page — no
 * backend logic or form submission. Every value is a DESIGN.md §11 placeholder
 * until the catalogue data lands (Phase 3).
 */

const PRODUCT_NAME = "[PRODUCT NAME HERE]";
const WHATSAPP_MESSAGE = `Hi, I'm interested in ${PRODUCT_NAME} and would like more details.`;

export function ProductInfo({ children }: { children: ReactNode }) {
  const phoneNumber = siteConfig.contact.whatsapp.replace(/[^0-9]/g, "");
  const whatsappHref = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-label text-muted-foreground">
          <li>
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/collections"
              className="transition-colors hover:text-primary"
            >
              [CATEGORY HERE]
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">[SUB-CATEGORY HERE]</li>
        </ol>
      </nav>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">{children}</div>
        <div className="flex flex-col lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
          <p className="mb-2 text-xs font-medium uppercase tracking-label text-muted-foreground">
            [CATEGORY HERE]
          </p>
          <h1 className="mb-5 font-heading text-4xl tracking-tight text-foreground">
            {PRODUCT_NAME}
          </h1>
          <div className="mb-4 flex items-baseline gap-3">
            <span className="font-body font-medium text-foreground">
              [PRICE HERE]
            </span>
            <span className="font-body text-sm text-muted-foreground line-through">
              [OLD PRICE HERE]
            </span>
          </div>
          <div className="mb-6 flex items-center gap-2 border-b border-border pb-6">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            <span className="font-body text-sm text-foreground">
              [AVAILABILITY HERE]
            </span>
          </div>
          <div className="mb-6 flex flex-col gap-4">
            <Link
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants(),
                "min-h-11 w-full gap-2.5 px-6 text-xs font-medium uppercase tracking-label",
              )}
            >
              <MessageCircle
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.5}
              />
              Enquire on WhatsApp
            </Link>
            <Link
              href="/contact#enquiry-form"
              className="flex min-h-11 w-full items-center justify-center rounded-lg px-6 text-xs font-medium uppercase tracking-label text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Send an enquiry
            </Link>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-border bg-secondary/60 p-4">
            <Truck
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              strokeWidth={1.5}
            />
            <p className="font-body text-sm text-foreground">
              [DELIVERY INFO HERE]
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
