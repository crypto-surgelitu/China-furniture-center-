import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";

/**
 * Home category tiles — rebuilt to the Stitch Home export (screen
 * 0ee4ba0ff813468aa291b1e3d02ebdaa): three bordered tiles on the ivory page,
 * each a 4:5 image (hover zoom 1.05 / 500ms) over a hairline-divided body row
 * with a title-lg serif label and an arrow that shifts to brand red on hover.
 * Labels come from siteConfig.navLinks so the tiles can never drift from the
 * navigation (Navbar.tsx derivation pattern).
 *
 * Deviation: the export tiles fill with stock photography; ours keep the
 * approved local tile images (next/image, correct `sizes`).
 */

// Pairing of image to route; the label is looked up from siteConfig below so a
// navLinks edit renames the tile too. Order is the MAPPING TABLE order
// (Phase 13i: owner photos, converted to 4:5 WebP — left to right home, office,
// outdoor). Alt text names the collection so each image stays meaningful.
const tiles = [
  {
    href: "/collections/home",
    image: "/images/home-furniture.webp",
    alt: "Home furniture collection",
  },
  {
    href: "/collections/office",
    image: "/images/office-furniture.webp",
    alt: "Office furniture collection",
  },
  {
    href: "/collections/outdoor",
    image: "/images/outdoor-furniture.webp",
    alt: "Outdoor & more furniture collection",
  },
] as const;

export function CategoryTiles() {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-content px-6 py-16 md:py-24">
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {tiles.map((tile, index) => {
            const label = siteConfig.navLinks.find(
              (link) => link.href === tile.href,
            )?.label;

            return (
              <li key={tile.href}>
                <FadeRise delay={Math.min(index, 5) * 0.08} className="h-full">
                  <Link
                    href={tile.href}
                    className="group block overflow-hidden border border-border bg-background"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
                      <Image
                        src={tile.image}
                        alt={tile.alt}
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border p-6">
                      <h2 className="font-heading text-title-lg text-foreground transition-colors duration-300 group-hover:text-brand-red">
                        {label}
                      </h2>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-5 shrink-0 text-taupe transition-colors duration-300 group-hover:text-brand-red"
                        strokeWidth={1.5}
                      />
                    </div>
                  </Link>
                </FadeRise>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
