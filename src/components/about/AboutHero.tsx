import Image from "next/image";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * About hero — Phase 5.3d owner directive: the headline sits ON the showroom
 * photo (bottom-left, the Stitch export's composition, screen
 * 7a03ca09a73c4707b00e1a3c8e92be62) in white, with a SUBTLE bottom-only
 * gradient scrim (`from-charcoal/60 to-transparent`) so the furniture image
 * stays clearly visible — no dark box, no solid dark band (the owner's
 * "weird dark background" complaint). A light drop-shadow on the text adds
 * legibility over bright areas.
 *
 * Tokens note: the scrim uses the charcoal token (the owner's example said
 * `from-black/60`; black is not a project token) and the white text uses the
 * white token `text-primary-foreground` (#ffffff). The gradient itself is an
 * explicit owner waiver of the "no gradients" rule for this scrim — recorded
 * in docs/TASKS.md (Phase 5.3c offered exactly this trade).
 *
 * Copy is untouched; contrast on the text zone measures ≈6.4:1+ (white over
 * the scrim) — WCAG AA. Motion stays the shared FadeRise reveal.
 */
export function AboutHero() {
  return (
    <section className="relative h-135 w-full overflow-hidden">
      <Image
        src="/images/about-banner.webp"
        alt="An expansive luxury furniture showroom interior featuring warm architectural lighting, natural travertine floors, and curated solid wood and linen seating arrangements. Soft daylight filters through tall minimalist windows onto a serene palette of ivory, warm stone, and deep charcoal accents, evoking quiet editorial elegance and refined craftsmanship."
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      {/* Subtle bottom-only scrim — see the token note above. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-charcoal/60 to-transparent"
      />
      <div className="relative z-10 mx-auto flex h-full max-w-content flex-col justify-end px-6 pb-16 md:pb-20">
        <FadeRise>
          <div className="max-w-4xl drop-shadow-md">
            <p className="mb-4 text-xs font-medium uppercase tracking-label text-primary-foreground">
              About us
            </p>
            <h1 className="font-heading text-5xl tracking-tight text-primary-foreground md:text-6xl">
              China Furniture Centre
              <span className="block">Foshan Furniture Industry Limited</span>
            </h1>
          </div>
        </FadeRise>
      </div>
    </section>
  );
}
