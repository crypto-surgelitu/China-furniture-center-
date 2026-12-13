import Image from "next/image";
import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";

/**
 * Home category tiles — DESIGN.md §8: three category tiles (Home Furniture,
 * Office Furniture, Outdoor & More). Labels come from siteConfig.navLinks so
 * the tiles can never drift from the navigation; only the image paths are
 * local. Tile images keep their natural 900×491 ratio (no crop). The small
 * uppercase label pattern is DESIGN.md §4.
 */

// Pairing of image to route; the label is looked up from siteConfig below so a
// navLinks edit renames the tile too (same derivation pattern as Navbar.tsx).
const tiles = [
  { href: "/collections/home", image: "/images/tile-home.webp" },
  { href: "/collections/office", image: "/images/tile-office.webp" },
  { href: "/collections/outdoor", image: "/images/tile-outdoor.webp" },
] as const;

export function CategoryTiles() {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-content px-6 py-16 md:py-24 lg:py-32">
        <FadeRise>
          <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3">
            {tiles.map((tile) => {
              const label = siteConfig.navLinks.find(
                (link) => link.href === tile.href,
              )?.label;

              return (
                <li key={tile.href}>
                  <Link href={tile.href} className="group block">
                    <div className="overflow-hidden">
                      <Image
                        src={tile.image}
                        alt=""
                        width={900}
                        height={491}
                        sizes="(min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="h-auto w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-4 text-xs font-medium uppercase tracking-label text-foreground transition-colors duration-200 group-hover:text-primary">
                      {label}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </FadeRise>
      </div>
    </section>
  );
}
