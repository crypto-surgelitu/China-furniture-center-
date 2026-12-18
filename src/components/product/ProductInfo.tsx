import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle, Truck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { formatPrice } from "@/lib/format";
import { cn, formatWhatsAppNumber } from "@/lib/utils";
import type { Product } from "@/features/products/types";

/**
 * Product summary — Stitch export (project 5487036220347946674, screen
 * f2f1022b58004413b1ab39a68cff7c50): full-width breadcrumb, then the export's
 * 12-column split (7-col gallery left via `children`, 5-col sticky summary
 * right; stacked on mobile). The summary carries the category label, product
 * title, price with struck-through old price, availability row, the CTAs and
 * the delivery note.
 *
 * Phase 3.2 (owner wiring): with a `product` the summary renders real
 * catalogue data — name, category breadcrumb, price / "Price on request",
 * struck-through old price and availability (DESIGN.md §8). Without it, the
 * previous placeholder rendering stays intact. CTAs keep the owner-approved
 * WhatsApp digit-strip logic and the /contact#enquiry-form link.
 */

const FALLBACK_NAME = "[PRODUCT NAME HERE]";

const AVAILABILITY_LABELS: Record<string, string> = {
  in_stock: "In stock",
  made_to_order: "Made to order",
  out_of_stock: "Out of stock",
};

export function ProductInfo({
  children,
  product,
  whatsappNumber,
}: {
  children: ReactNode;
  product?: Product | null;
  whatsappNumber?: string | null;
}) {
  const productName = product?.name ?? FALLBACK_NAME;
  const whatsappMessage = `Hi, I'm interested in ${productName} and would like more details.`;
  // Phase 3.4 QA (HIGH): the seed site_settings value is "[WHATSAPP HERE]" —
  // a non-null string whose digit-strip is empty, so the old `??` fallback
  // never engaged and the CTA rendered a recipient-less wa.me/?text= link.
  // Same candidate chain as WhatsAppButton: first value that yields a digit
  // wins (settings value → env/siteConfig); with none the primary CTA is not
  // rendered at all — the "Send an enquiry" link stays available.
  const phoneNumber = [whatsappNumber, siteConfig.contact.whatsapp]
    .filter((candidate): candidate is string => typeof candidate === "string")
    .map((candidate) => formatWhatsAppNumber(candidate))
    .find((digits) => digits.length > 0);
  const whatsappHref =
    phoneNumber !== undefined
      ? `https://wa.me/${phoneNumber}?text=${encodeURIComponent(whatsappMessage)}`
      : null;

  const categoryLabel = product?.categoryName ?? "[CATEGORY HERE]";

  // The sub-category NAME is not fetched by the product query yet; the crumb
  // shows Home / Category (aria-current on the category). Sub-categories
  // join the breadcrumb when the query resolves their names (Phase 3.3).
  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: categoryLabel, href: "/collections" },
  ];

  const priceText =
    product && product.price !== null
      ? formatPrice(product.price)
      : product && product.price === null
        ? "Price on request"
        : "[PRICE HERE]";
  const oldPriceText =
    product && product.oldPrice !== null ? formatPrice(product.oldPrice) : null;
  const availabilityText =
    product && product.availability
      ? (AVAILABILITY_LABELS[product.availability] ?? product.availability)
      : "[AVAILABILITY HERE]";

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-label text-muted-foreground">
          {breadcrumbItems.map((item, index) => {
            const isLast = index === breadcrumbItems.length - 1;
            return (
              <li key={item.label} className="flex items-center gap-2">
                {isLast ? (
                  <span aria-current="page">{item.label}</span>
                ) : (
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-primary"
                  >
                    {item.label}
                  </Link>
                )}
                {!isLast ? <span aria-hidden="true">/</span> : null}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">{children}</div>
        <div className="flex flex-col lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
          <p className="mb-2 text-xs font-medium uppercase tracking-label text-muted-foreground">
            {categoryLabel}
          </p>
          <h1 className="mb-5 font-heading text-4xl tracking-tight text-foreground">
            {productName}
          </h1>
          <div className="mb-4 flex items-baseline gap-3">
            <span className="font-body font-medium text-foreground">
              {priceText}
            </span>
            {oldPriceText ? (
              <span className="font-body text-sm text-muted-foreground line-through">
                {oldPriceText}
              </span>
            ) : null}
          </div>
          <div className="mb-6 flex items-center gap-2 border-b border-border pb-6">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            <span className="font-body text-sm text-foreground">
              {availabilityText}
            </span>
          </div>
          <div className="mb-6 flex flex-col gap-4">
            {whatsappHref !== null ? (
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
            ) : null}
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
              Delivery available across Kenya. Contact us for a quote.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
