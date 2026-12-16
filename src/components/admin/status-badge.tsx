import type { ReactNode } from "react";

/**
 * Admin status chips (Phase 3.6). Owner-approved mapping from the Stitch
 * export's Material surfaces (docs/TASKS.md §7):
 * - "new": export #FFDAD7 fill + brand-red text → bg-brand-red/10 +
 *   text-brand-red (computed contrast 5.6:1 on the card, WCAG AA ✓).
 * - "strong": export warm-stone chip → bg-stone text-charcoal (~13.6:1 ✓).
 * - "muted": export light-grey chip → hairline outline + taupe text
 *   (~5.2:1 on the card ✓) — taupe-on-stone would fail AA at 4.46:1.
 * Status meaning is always carried by the label text, never colour alone.
 */

const TONES = {
  new: "bg-brand-red/10 text-brand-red",
  strong: "bg-stone text-charcoal",
  muted: "border border-hairline text-taupe",
} as const;

export type StatusBadgeTone = keyof typeof TONES;

export function StatusBadge({
  tone,
  children,
}: {
  tone: StatusBadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-block rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap tracking-label ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
