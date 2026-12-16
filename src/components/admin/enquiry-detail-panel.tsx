import { Mail, MessageCircle, Phone } from "lucide-react";

import { EnquiryStatusSelect } from "@/components/admin/enquiry-status-select";
import { buttonVariants } from "@/components/ui/button";
import type { AdminEnquiry } from "@/features/enquiries/types";

/**
 * Enquiry detail panel (Stitch export "Admin Enquiries", right column) —
 * the "View" surface selected via `?view=<id>`. It is a server component:
 * customer PII (name, phone, email, message) is rendered as plain React text
 * nodes only (user-generated message text NEVER passes through
 * dangerouslySetInnerHTML) and never enters the client bundle. With no row
 * selected the panel renders the export's bracketed placeholders
 * (DESIGN.md §11) and its actions are disabled. "Reply on WhatsApp" opens a
 * chat with the CUSTOMER's number (established digit-strip pattern, no
 * invented pre-filled copy); "Call" is a tel: link. The export's product
 * image/price card is deferred — no product-by-id contract exposes image,
 * category or price (docs/TASKS.md §6).
 */

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function whatsappHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 0 ? `https://wa.me/${digits}` : null;
}

export function EnquiryDetailPanel({
  enquiry,
  productNameById,
}: {
  enquiry: AdminEnquiry | null;
  productNameById: Record<string, string>;
}) {
  const href = enquiry ? whatsappHref(enquiry.phone) : null;
  const statusLabel = enquiry
    ? `${enquiry.status.toUpperCase()} ENQUIRY`
    : "NEW ENQUIRY";
  const labelTone =
    !enquiry || enquiry.status === "new" ? "text-brand-red" : "text-taupe";
  const product =
    (enquiry ? productNameById[enquiry.productId ?? ""] : null) ??
    enquiry?.interest ??
    (enquiry ? "—" : "[PRODUCT NAME HERE]");

  return (
    <aside
      id="enquiry-detail"
      aria-label="Enquiry details"
      className="scroll-mt-24 border border-hairline bg-stone p-6 xl:p-8"
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-medium tracking-label ${labelTone}`}>
          {statusLabel}
        </span>
        <span className="text-sm text-taupe">
          {enquiry ? dateFormat.format(new Date(enquiry.createdAt)) : "[DATE HERE]"}
        </span>
      </div>
      <h2 className="mt-2 font-heading text-2xl tracking-tight break-words text-charcoal">
        {enquiry ? enquiry.name : "[CUSTOMER NAME HERE]"}
      </h2>

      <div className="mt-4 space-y-2.5 border-y border-hairline py-4">
        <div className="flex items-center gap-3">
          <Phone
            className="size-4 shrink-0 text-taupe"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="text-sm text-charcoal">
            {enquiry ? enquiry.phone : "[PHONE HERE]"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Mail
            className="size-4 shrink-0 text-taupe"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="break-all text-sm text-charcoal">
            {enquiry ? (enquiry.email ?? "—") : "[EMAIL HERE]"}
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-hairline bg-ivory p-3.5">
        <p className="text-xs font-medium tracking-label text-taupe">PRODUCT</p>
        <p className="mt-1 truncate font-heading text-lg text-charcoal">
          {product}
        </p>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-medium tracking-label text-taupe">
          MESSAGE
        </p>
        <p className="rounded-lg border border-hairline bg-ivory/60 p-4 text-sm leading-relaxed break-words text-charcoal">
          {enquiry ? enquiry.message : "[FULL MESSAGE HERE]"}
        </p>
      </div>

      <div className="mt-6 space-y-4 border-t border-hairline pt-4">
        <div className="flex flex-wrap items-center gap-3">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                className: "min-h-11 flex-1 gap-2 px-4 tracking-label",
              })}
            >
              <MessageCircle
                className="size-4"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Reply on WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled
              className={buttonVariants({
                className: "min-h-11 flex-1 gap-2 px-4 tracking-label",
              })}
            >
              <MessageCircle
                className="size-4"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Reply on WhatsApp
            </button>
          )}
          {enquiry ? (
            <a
              href={`tel:${enquiry.phone}`}
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 gap-2 px-5 tracking-label",
              })}
            >
              <Phone className="size-4" strokeWidth={1.5} aria-hidden="true" />
              Call
            </a>
          ) : (
            <button
              type="button"
              disabled
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 gap-2 px-5 tracking-label",
              })}
            >
              <Phone className="size-4" strokeWidth={1.5} aria-hidden="true" />
              Call
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-medium tracking-label text-taupe">
            STATUS
          </span>
          <div className="flex-1">
            <EnquiryStatusSelect
              enquiryId={enquiry ? enquiry.id : ""}
              status={enquiry ? enquiry.status : null}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
