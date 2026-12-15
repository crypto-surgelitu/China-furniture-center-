/**
 * The single KSh currency helpers (AGENTS.md §6). Prices are stored as
 * numeric(14,2) in KES; this module is the only place that renders them.
 *
 * - formatKsh(price)  → `KSh 3,450,000` (the full currency form)
 * - formatPrice(price) → `3,450,000` (cards and detail rows follow the
 *   Stitch export, which shows bare numbers)
 */

const numberFormat = new Intl.NumberFormat("en-KE", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatPrice(price: number): string {
  return numberFormat.format(price);
}

export function formatKsh(price: number): string {
  return `KSh ${numberFormat.format(price)}`;
}
