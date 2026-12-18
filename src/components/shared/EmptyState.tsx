import type { ReactNode } from "react";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * Shared catalogue empty state (Phase 12c) — the one branded "nothing here
 * yet" panel used by every product-render section (home featured pieces,
 * collections grid, suggested pieces) so an empty array never collapses into
 * a blank white void. It mirrors the /search screen's existing no-results
 * language (src/app/(public)/search/page.tsx): hairline-bordered ivory panel
 * on the section's band, Cormorant title in charcoal, taupe supporting text,
 * centred, with an optional action area (`children`) for the caller's link.
 *
 * Tokens only (DESIGN.md §3/§4): border-border hairline, bg-background ivory,
 * text-foreground charcoal, text-taupe secondary, font-heading Cormorant and
 * the label/body type-scale tokens.
 */

type EmptyStateProps = {
  /** Small uppercase eyebrow label, e.g. "Curated". */
  eyebrow?: string;
  /** Serif heading (Cormorant, charcoal). */
  title: string;
  /** Optional taupe supporting sentence. */
  description?: string;
  /** Optional action area (link/button), centred under the copy. */
  children?: ReactNode;
};

export function EmptyState({
  eyebrow,
  title,
  description,
  children,
}: EmptyStateProps) {
  return (
    <div className="border border-border bg-background p-8 text-center">
      <FadeRise>
        {eyebrow !== undefined ? (
          <p className="mb-2 font-body text-label-sm uppercase tracking-label text-taupe">
            {eyebrow}
          </p>
        ) : null}
        <p className="font-heading text-headline-sm text-foreground">{title}</p>
        {description !== undefined ? (
          <p className="mt-2 font-body text-body-md text-taupe">{description}</p>
        ) : null}
        {children !== undefined ? (
          <div className="mt-6 flex justify-center">{children}</div>
        ) : null}
      </FadeRise>
    </div>
  );
}
