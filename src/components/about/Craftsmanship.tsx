import Image from "next/image";
import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * About craftsmanship row — Stitch export (screen 7a03ca09a73c4707b00e1a3c8e92be62):
 * close-up image (caption set by the owner brief, Phase 11b: "Foshan
 * Furniture Showroom, Mombasa.") beside the craftsmanship copy.
 * "Explore Collections" is a real link to the
 * committed /collections route (owner direction 2026-12-14), styled as the
 * export's outline button (shadcn buttonVariants + the DESIGN.md §5 outline →
 * brand-red hover).
 */
export function Craftsmanship() {
  return (
    <section className="bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden border border-border bg-secondary">
                <Image
                  src="/images/about-craftsmanship.webp"
                  alt="Close-up editorial photograph of fine furniture craftsmanship showing hand-finished solid walnut wood joinery, brushed brass hardware, and textured oatmeal linen upholstery. Soft natural studio lighting highlights the warm grain and tactile surfaces against a calm ivory and warm stone backdrop."
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Foshan Furniture Showroom, Mombasa.
              </p>
            </div>
            <div className="space-y-5 lg:col-span-6 lg:pl-8">
              <p className="text-xs font-medium uppercase tracking-label text-primary">
                Craftsmanship
              </p>
              {/* Phase 5.1: section heading slides in gently (DESIGN.md §6). */}
              <FadeRise x={-24}>
                <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                  Consistent quality in every detail
                </h2>
              </FadeRise>
              <p className="text-base text-muted-foreground">
                Every piece in our collection is selected and built for
                longevity. From reinforced hardwood frames and high-resilience
                cushioning to smooth-glide hardware and weather-resistant
                outdoor weaves, we inspect each finish before it reaches our
                showroom floor.
              </p>
              <div className="pt-2">
                <Link
                  href="/collections"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-11 border-foreground px-6 text-xs font-medium uppercase tracking-label text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground",
                  )}
                >
                  Explore Collections
                </Link>
              </div>
            </div>
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
