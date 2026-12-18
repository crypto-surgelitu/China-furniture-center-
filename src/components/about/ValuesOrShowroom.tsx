import Image from "next/image";
import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * About showroom row — Stitch export (screen 7a03ca09a73c4707b00e1a3c8e92be62):
 * showroom copy beside the gallery image (caption set by the owner brief,
 * Phase 11b: "Foshan Furniture Showroom, Mombasa."). "Plan Your Visit" renders
 * href="/contact"; that route does not exist yet (Phase 2, next screen —
 * recorded in docs/TASKS.md §7 and NOT a defect per the owner 2026-12-14).
 * Styled as the export's outline button (shadcn buttonVariants + DESIGN.md §5
 * outline → brand-red hover).
 */
export function ValuesOrShowroom() {
  return (
    <section className="bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="order-2 space-y-5 lg:order-1 lg:col-span-6 lg:pr-8">
              <p className="text-xs font-medium uppercase tracking-label text-primary">
                The showroom
              </p>
              {/* Phase 5.1: section heading slides in gently (DESIGN.md §6). */}
              <FadeRise x={-24}>
                <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                  Experience the finishes in person
                </h2>
              </FadeRise>
              <p className="text-base text-muted-foreground">
                Choosing furniture is a tactile decision. Visit our Mombasa
                showroom to test seating comfort, compare timber tones and
                fabric swatches under natural light, and speak directly with our
                specialists about custom dimensions or project orders.
              </p>
              <div className="pt-2">
                <Link
                  href="/contact"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-11 border-foreground px-6 text-xs font-medium uppercase tracking-label text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground",
                  )}
                >
                  Plan Your Visit
                </Link>
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden border border-border bg-secondary">
                <Image
                  src="/images/about-showroom.webp"
                  alt="A serene, sunlit luxury furniture showroom gallery in Mombasa displaying curated dining tables, minimalist armchairs, and sculptural lighting. Warm ivory walls, travertine stone accents, and natural wood textures create an inviting, architectural atmosphere with generous negative space."
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Foshan Furniture Showroom, Mombasa.
              </p>
            </div>
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
