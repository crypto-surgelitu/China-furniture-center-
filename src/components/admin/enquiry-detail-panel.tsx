import { Mail, MessageCircle, Phone } from "lucide-react";

import { EnquiryStatusSelect } from "@/components/admin/enquiry-status-select";
import { buttonVariants } from "@/components/ui/button";
import { formatWhatsAppNumber } from "@/lib/utils";
import type { AdminEnquiry } from "@/features/enquiries/types";

/**
 * Enquiry detail panel (Stitch export "Admin Enquiries", right column) —
 * the "View" surface selected via `?view=<id>` (Phase 9.6b: rows select
 * themselves too, see EnquiryRow). It is a server component: customer PII
 * (name, phone, email, message) is rendered as plain React text nodes only
 * (user-generated message text NEVER passes through dangerouslySetInnerHTML)
 * and never enters a client component's props.
 *
 * With no selection it renders a plain, non-form empty state — the
 * DESIGN.md §11 bracketed placeholders that used to appear here read as a
 * broken form, and §11 placeholders are for content the owner has not
 * supplied yet, not for "nothing selected". Contrast rule for this panel
 * (WCAG AA, measured): taupe on the stone shell is 4.46:1 and FAILS, so
 * type sitting directly on stone is charcoal (13.4:1) and taupe is only used
 * on ivory surfaces (5.18:1). "Reply on WhatsApp" opens a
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
  const digits = formatWhatsAppNumber(phone);
  return digits.length > 0 ? `https://wa.me/${digits}` : null;
}

export function EnquiryDetailPanel({
  enquiry,
  productNameById,
}: {
  enquiry: AdminEnquiry | null;
  productNameById: Record<string, string>;
}) {
  // Nothing selected (or `?view=` matched no row): one quiet sentence, no
  // field labels and no input-shaped boxes. The surface is ivory, not the
  // selected panel's stone: taupe on ivory measures 5.18:1 (WCAG AA) while
  // taupe on stone measures 4.46:1 and fails, so the message keeps the
  // requested taupe token on a surface that can carry it.
  if (!enquiry) {
    return (
      <aside
        id="enquiry-detail"
        aria-label="Enquiry details"
        className="scroll-mt-24 border border-hairline bg-ivory p-6 xl:p-8"
      >
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
          <Mail
            className="size-8 text-taupe"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-taupe">
            Select an enquiry to view its details
          </p>
        </div>
      </aside>
    );
  }

  const href = whatsappHref(enquiry.phone);
  const product =
    productNameById[enquiry.productId ?? ""] ?? enquiry.interest ?? "—";

  return (
    <aside
      id="enquiry-detail"
      aria-label="Enquiry details"
      className="scroll-mt-24 border border-hairline bg-stone p-6 xl:p-8"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs font-medium tracking-label ${
            enquiry.status === "new" ? "text-brand-red" : "text-taupe"
          }`}
        >
          {enquiry.status.toUpperCase()} ENQUIRY
        </span>
        <span className="text-sm text-charcoal">
          {dateFormat.format(new Date(enquiry.createdAt))}
        </span>
      </div>
      <h2 className="mt-2 font-heading text-2xl tracking-tight break-words text-charcoal">
        {enquiry.name}
      </h2>

      <div className="mt-4 space-y-2.5 border-y border-hairline py-4">
        <div className="flex items-center gap-3">
          <Phone
            className="size-4 shrink-0 text-taupe"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="text-sm text-charcoal">{enquiry.phone}</span>
        </div>
        <div className="flex items-center gap-3">
          <Mail
            className="size-4 shrink-0 text-taupe"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="break-all text-sm text-charcoal">
            {enquiry.email ?? "—"}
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
        <p className="mb-2 text-xs font-medium tracking-label text-charcoal">
          MESSAGE
        </p>
        <p className="rounded-lg border border-hairline bg-ivory/60 p-4 text-sm leading-relaxed break-words text-charcoal">
          {enquiry.message}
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
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-medium tracking-label text-charcoal">
            STATUS
          </span>
          <div className="flex-1">
            <EnquiryStatusSelect
              enquiryId={enquiry.id}
              status={enquiry.status}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
