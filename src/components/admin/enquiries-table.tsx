import Link from "next/link";
import { Mail } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { EnquiryRow } from "@/components/admin/enquiry-row";
import { EnquiryStatusSelect } from "@/components/admin/enquiry-status-select";
import { buttonVariants } from "@/components/ui/button";
import type { AdminEnquiry } from "@/features/enquiries/types";

/**
 * Admin Enquiries table (DESIGN.md §9 screen 12, Stitch export "Admin
 * Enquiries"). Rows come from the staff read `getEnquiries()` and are
 * rendered as plain React text children — enquiry messages are
 * user-generated content and must NEVER pass through
 * dangerouslySetInnerHTML (owner brief, Phase 3.10). The status select per
 * row calls the live `updateEnquiryStatus()`; "Delete" is rendered DISABLED —
 * no delete contract exists and enquiries are never hard-deleted by design
 * (AGENTS.md §8) — flagged NEEDS-BACKEND in docs/TASKS.md §6. Selection has
 * two equivalent paths (Phase 9.6b): the whole row is clickable through the
 * `EnquiryRow` wrapper (mouse convenience — it pushes `?view=<id>`), and the
 * "View" link stays the keyboard affordance; both resolve server-side, so no
 * PII enters the client bundle. The table scrolls inside its own container
 * below lg (DESIGN.md §10).
 */

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const HEADINGS = ["Customer", "Phone", "Product", "Message preview", "Date", "Status"];

function messageSnippet(message: string): string {
  return message.length > 96 ? `${message.slice(0, 96)}…` : message;
}

export function EnquiriesTable({
  enquiries,
  productNameById,
  selectedId,
}: {
  enquiries: AdminEnquiry[];
  productNameById: Record<string, string>;
  selectedId: string | null;
}) {
  return (
    <AdminCard>
      {enquiries.length === 0 ? (
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <Mail
            className="size-8 text-taupe"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-taupe">No enquiries yet</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-96 border-collapse text-left">
              <caption className="sr-only">Customer enquiries</caption>
              <thead>
                <tr className="border-b border-hairline bg-stone/50">
                  {HEADINGS.map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-6 py-3.5 text-xs font-medium tracking-label text-taupe"
                    >
                      {heading}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="px-6 py-3.5 text-right text-xs font-medium tracking-label text-taupe"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {enquiries.map((enquiry) => {
                  const selected = enquiry.id === selectedId;
                  return (
                    <EnquiryRow
                      key={enquiry.id}
                      enquiryId={enquiry.id}
                      selected={selected}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`size-2 shrink-0 rounded-full ${
                              enquiry.status === "new"
                                ? "bg-brand-red"
                                : "bg-transparent"
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-heading text-lg leading-tight whitespace-nowrap text-charcoal">
                              {enquiry.name}
                            </p>
                            <p className="truncate text-sm text-taupe">
                              {enquiry.email ?? "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm whitespace-nowrap text-taupe">
                        {enquiry.phone}
                      </td>
                      <td className="px-6 py-4 text-sm whitespace-nowrap text-charcoal">
                        {productNameById[enquiry.productId ?? ""] ??
                          enquiry.interest ??
                          "—"}
                      </td>
                      <td className="px-6 py-4">
                        <p className="max-w-56 truncate text-sm text-taupe">
                          {messageSnippet(enquiry.message)}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-sm whitespace-nowrap text-taupe">
                        {dateFormat.format(new Date(enquiry.createdAt))}
                      </td>
                      <td className="px-6 py-4">
                        <EnquiryStatusSelect
                          enquiryId={enquiry.id}
                          status={enquiry.status}
                          className="w-32"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/enquiries?view=${enquiry.id}`}
                            aria-current={selected ? "true" : undefined}
                            className={buttonVariants({
                              variant: "outline",
                              className: "min-h-11 px-4",
                            })}
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            disabled
                            className={buttonVariants({
                              variant: "outline",
                              className:
                                "min-h-11 border-brand-red px-4 text-brand-red disabled:pointer-events-none disabled:opacity-50",
                            })}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </EnquiryRow>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-hairline px-6 py-4">
            <p className="text-sm text-taupe">
              Showing {enquiries.length}{" "}
              {enquiries.length === 1 ? "enquiry" : "enquiries"}
            </p>
          </div>
        </>
      )}
    </AdminCard>
  );
}
