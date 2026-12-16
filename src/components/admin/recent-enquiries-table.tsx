import Link from "next/link";

import type { AdminEnquiry } from "@/features/enquiries/types";

import { AdminCard } from "./admin-card";
import { StatusBadge, type StatusBadgeTone } from "./status-badge";

/**
 * Dashboard "Recent enquiries" table (Phase 3.6, Stitch export). Renders the
 * staff read listAdminEnquiries() — the rows contain customer PII and exist
 * only behind requireStaff() (page + query). The table scrolls inside its
 * own bordered container below lg (docs/DESIGN.md §10); columns keep the
 * export's natural wrapping and are never squeezed.
 */

const STATUS: Record<
  AdminEnquiry["status"],
  { label: string; tone: StatusBadgeTone }
> = {
  new: { label: "New", tone: "new" },
  contacted: { label: "Replied", tone: "strong" },
  closed: { label: "Archived", tone: "muted" },
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function RecentEnquiriesTable({
  enquiries,
  productNameById,
}: {
  enquiries: AdminEnquiry[];
  productNameById: Record<string, string>;
}) {
  return (
    <AdminCard>
      <div className="flex items-center justify-between gap-4 border-b border-hairline px-6 py-5">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Recent enquiries
        </h2>
        <Link
          href="/admin/enquiries"
          className="inline-flex min-h-11 items-center text-xs font-medium tracking-label text-charcoal transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          View all
        </Link>
      </div>
      {enquiries.length === 0 ? (
        <p className="p-6 text-sm text-taupe">No enquiries yet</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-96 border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-stone/50">
                <th scope="col" className="px-6 py-3.5 text-xs font-medium tracking-label text-taupe">
                  Customer
                </th>
                <th scope="col" className="px-6 py-3.5 text-xs font-medium tracking-label text-taupe">
                  Product
                </th>
                <th scope="col" className="px-6 py-3.5 text-xs font-medium tracking-label text-taupe">
                  Date
                </th>
                <th scope="col" className="px-6 py-3.5 text-right text-xs font-medium tracking-label text-taupe">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {enquiries.map((enquiry) => {
                const status = STATUS[enquiry.status];
                return (
                  <tr
                    key={enquiry.id}
                    className="transition-colors duration-200 hover:bg-stone/50"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-charcoal">
                      {enquiry.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-taupe">
                      {productNameById[enquiry.productId ?? ""] ??
                        enquiry.interest ??
                        "—"}
                    </td>
                    <td className="px-6 py-4 text-sm text-taupe">
                      {dateFormat.format(new Date(enquiry.createdAt))}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
}
