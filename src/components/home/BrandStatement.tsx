import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";

/**
 * Home brand statement — rebuilt to the Stitch Home export (screen
 * 0ee4ba0ff813468aa291b1e3d02ebdaa), which builds this band from TWO sections
 * on warm stone: (1) a 5/7 split with a 3:4 craft image and the "About us"
 * column — eyebrow, headline-lg "Foshan Furniture Industry Limited", the
 * company profile and an "Our story" link; (2) the numbered capability row
 * (01 Design / 02 Manufacturing / 03 Delivery) divided by hairlines.
 *
 * FONT BUG (Phase 5.2, fixed): the statement paragraph renders in
 * `font-body-lg` (Inter) in the export — it is body copy, not a serif display
 * statement. The previous serif rendering is corrected to the body font token.
 *
 * Content: the company profile comes from DESIGN.md §1a via siteConfig (the
 * export shows a trimmed variant of the same text); the capability lines are
 * the export's own copy. No invented facts.
 *
 * Deviation: the export sets taupe body copy on warm stone, which is 4.46:1
 * (below WCAG AA) — the repo's documented decision keeps text-foreground on
 * stone; taupe stays only where it passes (the 24px numerals are large text).
 */

const capabilities = [
  {
    number: "01",
    title: "Design",
    body: "Product development tailored to the Kenyan market, drawing on established furniture industry resources.",
  },
  {
    number: "02",
    title: "Manufacturing",
    body: "Integrated manufacturing capabilities focused on delivering consistent quality across every piece.",
  },
  {
    number: "03",
    title: "Delivery",
    body: "End-to-end coordination from our Mombasa base through to finished delivery and customer service.",
  },
] as const;

export function BrandStatement() {
  return (
    <>
      <section className="border-t border-border bg-secondary">
        <div className="mx-auto max-w-content px-6 py-20 md:py-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <FadeRise>
                <div className="relative aspect-[3/4] overflow-hidden rounded border border-border bg-background">
                  <Image
                    src="/images/about-craftsmanship.webp"
                    alt="Crafted timber joinery and woven upholstery detail"
                    fill
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </FadeRise>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <FadeRise delay={0.12}>
                <p className="mb-3 font-body text-label-sm uppercase tracking-label text-foreground">
                  About us
                </p>
                <h2 className="mb-6 font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                  Foshan Furniture Industry Limited
                </h2>
                {/* Body copy — Inter body-lg per the export (font bug fixed). */}
                <p className="mb-8 font-body text-body-lg text-foreground">
                  {siteConfig.companyProfile}
                </p>
                <Link
                  href="/about"
                  className="inline-flex min-h-11 items-center gap-2 border-b border-foreground pb-1 font-body text-label-lg uppercase tracking-label text-foreground transition-colors duration-300 hover:border-brand-red hover:text-brand-red"
                >
                  <span>Our story</span>
                  <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
                </Link>
              </FadeRise>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="How we work"
        className="border-t border-b border-border bg-secondary"
      >
        <div className="mx-auto max-w-content px-6 pb-20 md:pb-28">
          <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
            {capabilities.map((item, index) => (
              <FadeRise
                key={item.number}
                delay={Math.min(index, 5) * 0.08}
                className={index === 0 ? "md:pr-8" : index === 1 ? "md:px-8" : "md:pl-8"}
              >
                <div className="py-8 md:pt-12 md:pb-0">
                  <span className="mb-3 block font-heading text-headline-sm text-taupe">
                    {item.number}
                  </span>
                  <h3 className="mb-3 font-heading text-headline-sm text-foreground">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-foreground">{item.body}</p>
                </div>
              </FadeRise>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
