import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * Collections hero — DESIGN.md §8 "page title" band, matched to the Stitch
 * export (project 5487036220347946674, screen 7e246978163c4f049fb39e93eddc6705):
 * a text-only ivory band. The screen has no banner image (13 hosted URLs = 12
 * product photos + the logo), confirmed with the owner 2026-12-14. Headline
 * and subtext are the export's copy; the eyebrow uses the DESIGN.md §4 small
 * uppercase label pattern.
 *
 * Phase 9.4 (owner): a quiet "Back to Home" link sits above the eyebrow,
 * left-aligned with the max-w-content column. Shared by /collections and
 * /collections/[category], so every catalogue route gets it from one place.
 */
export function CollectionsHero() {
  return (
    <section className="border-b border-border bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 pt-16 pb-10 md:pt-24 md:pb-12">
          <Link
            href="/"
            className="mb-4 flex min-h-11 items-center gap-2 text-sm text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
            Back to Home
          </Link>
          <p className="mb-3 text-xs font-medium uppercase tracking-label text-muted-foreground">
            Catalogue
          </p>
          <h1 className="mb-4 font-heading text-5xl tracking-tight text-foreground md:text-6xl">
            Furniture
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Explore our curated pieces for home, office, and outdoor living.
          </p>
        </div>
      </FadeRise>
    </section>
  );
}
