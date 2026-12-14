import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";

/**
 * Contact page header — Stitch export (project 5487036220347946674, screen
 * dd947c6e346f4112b7d618349a8172f2): a warm-stone band (the export has no hero
 * image on this screen) with a breadcrumb, the "Contact us" headline and its
 * subtext. Taupe copy on the stone band would be 4.46:1 (below WCAG AA), so the
 * breadcrumb and subtext use text-foreground — the recorded footer/eyebrow
 * contrast decision (docs/TASKS.md §7).
 */
export function ContactHero() {
  return (
    <section className="border-b border-border bg-secondary">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex items-center gap-2 text-xs font-medium uppercase tracking-label text-foreground">
              <li>
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Contact</li>
            </ol>
          </nav>
          <h1 className="mb-3 font-heading text-5xl tracking-tight text-foreground md:text-6xl">
            Contact us
          </h1>
          <p className="max-w-2xl text-lg text-foreground">
            Visit our showroom, call us or send an enquiry.
          </p>
        </div>
      </FadeRise>
    </section>
  );
}
