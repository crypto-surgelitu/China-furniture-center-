"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Product gallery — Stitch export (project 5487036220347946674, screen
 * f2f1022b58004413b1ab39a68cff7c50): large 4:3 main image in a `relative`
 * container with next/image fill (the About/Home defect class is not repeated),
 * circular prev/next arrows over the image, and the export's 5-thumbnail strip
 * below (grid-cols-3 mobile / grid-cols-5 desktop per owner).
 *
 * Gallery model (owner 2026-12-14): 6 images with the hero at index 0; the
 * strip shows the 5 thumbnails (indices 1–5) — clicking one sets the active
 * index — and the arrows cycle all 6 with wraparound so the hero is always
 * reachable. Active thumb: 2px brand-red border. Inactive thumbs: opacity-60
 * with hover 100. The arrow buttons are 44px hit areas wrapping the export's
 * 40px visible circle (owner spec + the 44px touch law). No zoom/magnifier
 * (owner: Phase 2 visual-only); touch swipe on the main image is the DESIGN §10
 * mobile requirement ("gallery swipeable on mobile"). Every image value is a
 * DESIGN.md §11 placeholder until the catalogue data lands (Phase 3).
 *
 * Phase 3.4 (owner wiring): the page passes the product's real image list
 * (product_images rows, normalised for <Image>); `undefined` — no backend
 * configured — keeps the Phase-2 static set above, while an array is real
 * data: a non-empty list renders those photos, and an empty list renders the
 * neutral "No image" panel (ProductCard precedent — a configured product
 * never borrows another piece's photos, audit rule 2026-12-15).
 */

type GalleryImage = {
  src: string;
  alt: string;
};

const fallbackImages: readonly GalleryImage[] = [
  {
    src: "/images/product-sofa-hero.webp",
    alt: "A sculptural minimalist luxury sofa upholstered in warm ivory bouclé fabric, resting on a low-profile solid walnut base inside a sunlit architectural showroom. Soft natural daylight streams across the textured linen curtains and travertine stone floor, highlighting the refined tailoring and calm, editorial luxury aesthetic in warm neutral tones.",
  },
  {
    src: "/images/product-sofa-thumb-01.webp",
    alt: "Front three-quarter view of a bespoke minimalist ivory bouclé sofa with solid walnut plinth in a serene, sunlit architectural gallery space with warm stone walls and soft shadows.",
  },
  {
    src: "/images/product-sofa-thumb-02.webp",
    alt: "Close-up detail of fine bouclé upholstery stitching and curved armrest profile of a luxury sofa against a warm ivory plaster wall in soft morning light.",
  },
  {
    src: "/images/product-sofa-thumb-03.webp",
    alt: "Side profile of a low-slung contemporary luxury sofa showing its sculpted walnut wood base and deep tailored cushions in a minimalist showroom.",
  },
  {
    src: "/images/product-sofa-thumb-04.webp",
    alt: "Macro texture photograph of natural European walnut wood joinery meeting textured cream bouclé fabric in warm architectural lighting.",
  },
  {
    src: "/images/product-sofa-thumb-05.webp",
    alt: "Elevated angled view of a luxury three-seater sofa styled with a travertine coffee table in a calm, gallery-like living room with neutral tones.",
  },
] as const;

const SWIPE_THRESHOLD_PX = 50;

export function ProductGallery({ images }: { images?: GalleryImage[] }) {
  // undefined = no backend → static Phase-2 fallback set; an array = real
  // data (an empty array is a real product with no images → neutral panel
  // below, never another piece's photos).
  const gallery = images !== undefined ? images : fallbackImages;
  const [index, setIndex] = useState<number>(0);
  const touchStartX = useRef<number | null>(null);
  const showThumbs = gallery.length > 1;

  function step(delta: number) {
    if (gallery.length === 0) return;
    setIndex((current) => (current + delta + gallery.length) % gallery.length);
  }

  const active = gallery[Math.min(index, gallery.length - 1)];

  return (
    <div className="flex flex-col gap-4">
      {/* Plain container: the strip selects images via aria-pressed toggles, so
          no tab/tabpanel roles apply here (auditor 2026-12-14 — the previous
          partial tabs pattern had no selected tab while the hero was shown). */}
      <div
        className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-secondary"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) <= SWIPE_THRESHOLD_PX) return;
          step(delta > 0 ? -1 : 1);
        }}
      >
        {gallery.length === 0 ? (
          // Real product, zero images (Phase 3.4 QA): neutral token panel,
          // same copy/styling as ProductCard — never the static sofa set.
          <div
            aria-hidden="true"
            className="flex size-full items-center justify-center text-xs font-medium uppercase tracking-label text-foreground"
          >
            No image
          </div>
        ) : (
          <>
            <Image
              src={active.src}
              alt={active.alt}
              fill
              priority
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover"
            />
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  tabIndex={0}
                  aria-label="Previous image"
                  onClick={() => step(-1)}
                  className="absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="flex size-10 items-center justify-center rounded-full border border-border bg-background/90 text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground">
                    <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
                  </span>
                </button>
                <button
                  type="button"
                  tabIndex={0}
                  aria-label="Next image"
                  onClick={() => step(1)}
                  className="absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="flex size-10 items-center justify-center rounded-full border border-border bg-background/90 text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground">
                    <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
                  </span>
                </button>
              </>
            )}
          </>
        )}
      </div>
      {/* Thumbnail strip only when there is more than one image — a single
          catalogue photo renders the hero alone (Phase 3.4 seed has one
          image per product). */}
      {showThumbs && (
        <div
          role="group"
          aria-label="Product gallery thumbnails"
          className="grid grid-cols-3 gap-3 lg:grid-cols-5"
        >
          {gallery.slice(1).map((image, offset) => {
            const imageIndex = offset + 1;
            const isSelected = imageIndex === index;
            return (
              <button
                key={image.src}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Show image ${imageIndex + 1} of ${gallery.length}`}
                onClick={() => setIndex(imageIndex)}
                className={cn(
                  "relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition-opacity motion-reduce:transition-none",
                  isSelected
                    ? "border-primary"
                    : "border-transparent opacity-60 hover:opacity-100",
                )}
              >
                <Image
                  src={image.src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 15vw, 30vw"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
