import type { ReactNode } from "react";

/**
 * Shared admin card surface (Phase 3.6). Uses the EXACT class set of the
 * public ProductCard (`border border-border bg-background`, square corners)
 * so admin and public cards are identical (owner directive). Token mapping
 * (owner-approved, recorded in docs/TASKS.md §7): the Stitch export's
 * #FFFFFF card fill maps to bg-background + the hairline border — no white,
 * no new tokens, DESIGN §3 untouched.
 */
export function AdminCard({
  className = "",
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`border border-border bg-background ${className}`}>
      {children}
    </div>
  );
}
