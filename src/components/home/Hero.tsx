import Image from "next/image";
import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * Home hero — DESIGN.md §8: full-bleed editorial hero with one headline and
 * one "Explore the collection" link. The photo is bright and low-contrast, so
 * the headline uses charcoal (text-foreground) over the light lower-left area;
 * the logo never sits on photography (DESIGN.md §2 — it lives in the header).
 * Headline text is the DESIGN.md §11 placeholder until the owner supplies copy.
 */
export function Hero() {
  return (
    <section className="relative aspect-square w-full overflow-hidden sm:aspect-video">
      <Image
        src="/images/hero-living.webp"
        alt="Living room with a cream sofa, wooden coffee table and floor-to-ceiling windows"
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0">
        <div className="mx-auto flex h-full max-w-content flex-col justify-end px-6 pb-12 md:pb-16">
          {/* Phase 5.1: headline first, CTA 150ms behind — one calm beat. */}
          <FadeRise>
            <h1 className="max-w-3xl font-heading text-6xl tracking-tight text-foreground md:text-8xl">
              [HEADLINE HERE]
            </h1>
          </FadeRise>
          <FadeRise delay={0.15}>
            <Link
              href="/collections"
              className="mt-6 inline-flex min-h-11 items-center border-b border-foreground pb-1 text-base font-medium text-foreground transition-colors duration-300 hover:border-primary hover:text-primary"
            >
              Explore the collection
            </Link>
          </FadeRise>
        </div>
      </div>
    </section>
  );
}
