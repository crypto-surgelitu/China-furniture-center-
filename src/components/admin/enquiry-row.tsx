"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Enquiry table row (Phase 9.6b) — the row itself selects the enquiry, so a
 * click anywhere on it opens the detail pane via `?view=<id>` instead of
 * forcing the small "View" button. It is a client component ONLY for the
 * click handler: the cells stay server-rendered children, so customer PII
 * still renders on the server and only `id` + `selected` cross the boundary
 * (the same data-minimisation rule as `EnquiryStatusSelect`).
 *
 * Keyboard users keep the real `<a>` in the Actions cell as the equivalent
 * affordance (a focusable link per row beats one extra tab stop per row), and
 * clicks that land on any interactive descendant — the status select, View,
 * Delete — are ignored so those controls keep their own behaviour.
 */

// Below xl the pane sits under the table, so selection scrolls it into view.
// `block: "nearest"` is a no-op when it is already visible (xl), and
// scroll-mt-24 on the aside clears the sticky admin header.
function revealDetailPane(): void {
  if (typeof document === "undefined") return;
  const pane = document.getElementById("enquiry-detail");
  if (!pane) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  pane.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
}

export function EnquiryRow({
  enquiryId,
  selected,
  children,
}: {
  enquiryId: string;
  selected: boolean;
  children: ReactNode;
}) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLTableRowElement>) {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("a, button, select, input, textarea, label")
    ) {
      return;
    }
    router.push(`/admin/enquiries?view=${enquiryId}`);
    revealDetailPane();
  }

  return (
    <tr
      onClick={handleClick}
      // Selection keeps the table's existing token pattern: the stone wash the
      // row already used for `selected`, clearly stronger than the hover tint.
      className={cn(
        "cursor-pointer transition-colors duration-150",
        selected ? "bg-stone/60 hover:bg-stone/60" : "hover:bg-stone/50",
      )}
    >
      {children}
    </tr>
  );
}
