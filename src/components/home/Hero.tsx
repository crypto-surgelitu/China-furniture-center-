import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * Home hero — rebuilt to the Stitch Home export (project 5487036220347946674,
 * screen 0ee4ba0ff813468aa291b1e3d02ebdaa): full-bleed image band (min-h
 * 560/680), content bottom-left in a max-w-2xl column, display-lg headline
 * (Cormorant 56/32px, light, slight negative tracking), body-lg subtitle and a
 * underlined label-lg CTA with an arrow. Export copy is used where the export
 * provides it (headline, subtitle, CTA); the logo never sits on photography
 * (DESIGN.md §2 — it lives in the header).
 *
 * Deviations from the export, both deliberate:
 * - The export's `bg-gradient-to-t from-charcoal/70` scrim is a gradient, which
 *   the design law bans. A flat charcoal/70 wash gives the same darkness where
 *   the text sits (worst-case contrast on the brightest photo area ≈ 6.4:1,
 *   WCAG AA) without a gradient.
 * - `text-on-primary` maps to the ivory `background` token here (warm white on
 *   the wash); the CTA hover shifts to the `stone` token because the export's
 *   `primary-fixed` hover colour is not part of this design system.
 * Motion: Phase 5.1 fade-and-rise beats (headline → subtitle → CTA).
 */
export function Hero() {
  return (
    <section className="relative flex min-h-140 w-full items-end overflow-hidden border-b border-border md:min-h-170">
      <Image
        src="/images/hero-living.webp"
        alt="Living room with a cream sofa, wooden coffee table and floor-to-ceiling windows"
        fill
        priority
        sizes="100vw"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* Flat legibility wash (see doc comment) — token colour only. */}
      <div aria-hidden="true" className="absolute inset-0 bg-charcoal/70" />
      <div className="relative z-10 w-full max-w-content px-6 py-16 md:py-24">
        <div className="max-w-2xl">
          <FadeRise>
            <h1 className="mb-4 font-heading text-display-lg-mobile text-background md:text-display-lg">
              Furniture for home, office and outdoor
            </h1>
          </FadeRise>
          <FadeRise delay={0.15}>
            <p className="mb-8 max-w-xl font-body text-body-lg text-background/90">
              Design, manufacturing and delivery from our base in Mombasa.
            </p>
          </FadeRise>
          <FadeRise delay={0.3}>
            <Link
              href="/collections"
              className="inline-flex min-h-11 items-center gap-2 border-b border-background pb-1 font-body text-label-lg text-background transition-colors duration-300 hover:border-stone hover:text-stone"
            >
              <span>Explore the collection</span>
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </Link>
          </FadeRise>
        </div>
      </div>
    </section>
  );
}
