import Image from "next/image";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * About hero — Phase 5.3c owner directive ("remove the dark background/scrim",
 * "text beside or below image, not on top of a dark overlay"): the previous
 * export-derived dark banner (charcoal band + 75% photo + flat charcoal overlay
 * + ivory text) is replaced by a light hero — the showroom photo as a clean
 * full-width band with the headline BELOW it on ivory in charcoal.
 *
 * NOTE (recorded in docs/TASKS.md): the Stitch About export itself renders the
 * dark treatment (bg-charcoal + gradient scrim + ivory text); this light hero
 * is an explicit owner override of that export.
 *
 * Contrast: charcoal on ivory ≈ 15:1 (WCAG AAA); the "About us" eyebrow uses
 * the taupe label token (5.18:1 on ivory, AA). No scrim, no gradient. Copy is
 * untouched ("DO NOT REWRITE COPY"); the band keeps the export's 540px height
 * and the motion stays the shared FadeRise reveal.
 */
export function AboutHero() {
  return (
    <section className="w-full bg-background">
      <div className="relative h-135 w-full overflow-hidden">
        <Image
          src="/images/about-banner.webp"
          alt="An expansive luxury furniture showroom interior featuring warm architectural lighting, natural travertine floors, and curated solid wood and linen seating arrangements. Soft daylight filters through tall minimalist windows onto a serene palette of ivory, warm stone, and deep charcoal accents, evoking quiet editorial elegance and refined craftsmanship."
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>
      <div className="mx-auto max-w-content px-6 py-16 md:py-24">
        <FadeRise>
          <p className="mb-4 text-xs font-medium uppercase tracking-label text-muted-foreground">
            About us
          </p>
          <h1 className="max-w-4xl font-heading text-5xl tracking-tight text-foreground md:text-6xl">
            China Furniture Center
            <span className="block">Foshan Furniture Industry Limited</span>
          </h1>
        </FadeRise>
      </div>
    </section>
  );
}
