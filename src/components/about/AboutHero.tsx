import Image from "next/image";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * About hero — Stitch export (project 5487036220347946674, screen
 * 7a03ca09a73c4707b00e1a3c8e92be62): full-bleed dark banner (charcoal band +
 * showroom photo at 75% opacity) with a FLAT charcoal overlay behind the text
 * block only (owner decision 2026-12-14 — "flat overlay, no gradient";
 * DESIGN.md §6 forbids gradients). Measured on the real asset: the text region
 * is dark (mean luminance 0.217), so bg-foreground/60 keeps ivory text at
 * 7.83:1 (WCAG AA). Headline is the export's own two-line copy (owner choice
 * "Export-literal"); height is the export's 540px via the spacing scale.
 */
export function AboutHero() {
  return (
    <section className="relative h-135 w-full overflow-hidden bg-foreground">
      <Image
        src="/images/about-banner.webp"
        alt="An expansive luxury furniture showroom interior featuring warm architectural lighting, natural travertine floors, and curated solid wood and linen seating arrangements. Soft daylight filters through tall minimalist windows onto a serene palette of ivory, warm stone, and deep charcoal accents, evoking quiet editorial elegance and refined craftsmanship."
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-75"
      />
      <div className="relative z-10 mx-auto flex h-full max-w-content flex-col justify-end px-6 pb-16 md:pb-20">
        <FadeRise>
          <div className="max-w-4xl bg-foreground/60 p-6">
            <p className="mb-4 text-xs font-medium uppercase tracking-label text-background">
              About us
            </p>
            <h1 className="font-heading text-5xl tracking-tight text-background md:text-6xl">
              China Furniture Center
              <span className="block">Foshan Furniture Industry Limited</span>
            </h1>
          </div>
        </FadeRise>
      </div>
    </section>
  );
}
