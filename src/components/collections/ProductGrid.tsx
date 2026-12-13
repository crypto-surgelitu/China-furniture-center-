import Image from "next/image";

import { FadeRise } from "@/components/home/fade-rise";
import { Button } from "@/components/ui/button";

/**
 * Collections product grid — DESIGN.md §5 product card (4:5 image, thin
 * hairline, small uppercase category label, serif name, price with struck
 * through old price when on offer, "Read more" outline button) at the
 * owner-specified grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-3, gap-6).
 * Category labels follow the Stitch export (screen 7e246978163c4f049fb39e93eddc6705)
 * where each label already matches its image. The "Offer" markers and old
 * prices are exactly the three cards the export marks as offers. All product
 * values are DESIGN.md §11 placeholders until the catalogue data lands.
 * Cards are ivory panels so the taupe label meets WCAG AA (5.18:1 on ivory;
 * taupe on stone is 4.46:1 — see docs/TASKS.md §7).
 */

type CataloguePiece = {
  image: string;
  alt: string;
  category: "Home Furniture" | "Office Furniture" | "Outdoor & More";
  offer: boolean;
};

const pieces: readonly CataloguePiece[] = [
  {
    image: "/images/furniture-product-01.webp",
    alt: "A bespoke three-seater linen sofa with warm walnut timber legs set inside a serene, sunlit minimalist luxury showroom. The backdrop features soft ivory plaster walls and warm stone flooring, bathed in gentle natural daylight. The editorial composition highlights tactile woven upholstery, clean architectural lines, and a calm, understated palette of ivory, taupe, and charcoal.",
    category: "Home Furniture",
    offer: true,
  },
  {
    image: "/images/furniture-product-02.webp",
    alt: "An architectural executive desk crafted from rich smoked oak veneer with brushed bronze accents in a quiet, gallery-like office showroom. Soft diffused daylight illuminates the smooth wood grain against warm ivory walls and stone floors. The minimalist editorial photography emphasizes precision joinery, restrained luxury, and calm neutral tones.",
    category: "Office Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-03.webp",
    alt: "A sculpted teakwood outdoor lounge chair with weather-resistant ivory cushions placed on a sunlit stone terrace. Warm architectural shadows fall across the travertine floor, framed by minimalist stucco walls. The editorial showroom aesthetic blends natural timber textures with a serene, resort-inspired palette of warm stone and cream.",
    category: "Outdoor & More",
    offer: false,
  },
  {
    image: "/images/furniture-product-04.webp",
    alt: "A low-profile boucle accent armchair with a curved ash wood frame in a tranquil sitting room vignette. Bathed in soft morning light against an ivory limewash wall, the chair showcases plush ivory upholstery and refined sculptural proportions. The mood is calm, tactile, and unmistakably editorial luxury.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-05.webp",
    alt: "An ergonomic high-back executive leather chair upholstered in warm cognac-taupe full-grain leather with a matte charcoal aluminum base. Photographed in a minimalist architectural studio with soft natural side lighting and ivory backdrop, highlighting fine stitching and understated executive elegance.",
    category: "Office Furniture",
    offer: true,
  },
  {
    image: "/images/furniture-product-06.webp",
    alt: "A solid travertine and walnut dining table surrounded by minimalist wishbone chairs in a sunlit editorial dining space. Soft ivory walls and natural linen curtains create an airy, gallery-like atmosphere. The composition celebrates organic stone veining, warm wood tones, and timeless architectural balance.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-07.webp",
    alt: "A woven synthetic-rattan outdoor bistro set with two armchairs and a round travertine-top table on a coastal stone balcony. Warm afternoon sunlight casts gentle shadows across the ivory plaster backdrop. The editorial styling evokes quiet luxury, durability, and a cohesive warm neutral palette.",
    category: "Outdoor & More",
    offer: true,
  },
  {
    image: "/images/furniture-product-08.webp",
    alt: "A long minimalist conference table in matte walnut with concealed cable management, paired with sleek taupe upholstered chairs in a bright architectural boardroom. Natural daylight streams through tall windows onto ivory walls, creating a calm, refined corporate showroom aesthetic.",
    category: "Office Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-09.webp",
    alt: "A sculptural fluted travertine coffee table resting on a hand-knotted wool rug in a serene living room setting. Soft diffused light highlights the porous stone texture against warm stone and ivory tones. The editorial photography feels quiet, architectural, and effortlessly luxurious.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-10.webp",
    alt: "A minimalist powder-coated charcoal aluminum outdoor sun lounger with plush ivory linen-weave cushions beside a calm courtyard pool. Soft natural sunlight and clean architectural lines evoke a tranquil luxury resort atmosphere in warm stone and cream tones.",
    category: "Outdoor & More",
    offer: false,
  },
  {
    image: "/images/furniture-product-11.webp",
    alt: "A low-slung walnut and cane credenza sideboard styled with ceramic vessels in a warm, sunlit sitting room. Crisp ivory walls and travertine accents frame the piece, showcasing fine joinery and woven rattan door panels in an editorial showroom setting.",
    category: "Home Furniture",
    offer: false,
  },
  {
    image: "/images/furniture-product-12.webp",
    alt: "A tall architectural open-shelf bookcase crafted from blackened steel and warm oak shelves in a serene executive study. Soft natural light illuminates curated design books and ceramic objects against an ivory wall, embodying minimalist editorial luxury.",
    category: "Office Furniture",
    offer: false,
  },
];

export function ProductGrid() {
  return (
    <section aria-label="Catalogue products" className="bg-secondary">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 pt-12 md:pt-16">
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {pieces.map((piece) => (
              <li key={piece.image}>
                <article className="flex h-full flex-col border border-border bg-background">
                  <div className="group relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={piece.image}
                      alt={piece.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                    />
                    {piece.offer ? (
                      <span className="absolute top-3 left-3 border border-border bg-background/95 px-2.5 py-1 text-xs font-medium uppercase tracking-label text-primary">
                        Offer
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col items-start gap-2 p-6">
                    <p className="text-xs font-medium uppercase tracking-label text-muted-foreground">
                      {piece.category}
                    </p>
                    <h2 className="font-heading text-2xl text-foreground">
                      [PRODUCT NAME HERE]
                    </h2>
                    <p className="flex items-baseline gap-3">
                      <span className="font-body font-medium text-foreground">
                        [PRICE HERE]
                      </span>
                      {piece.offer ? (
                        <span className="font-body text-sm text-muted-foreground line-through">
                          [OLD PRICE HERE]
                        </span>
                      ) : null}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2 min-h-11 border-foreground px-6 text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      Read more
                    </Button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </FadeRise>
    </section>
  );
}
