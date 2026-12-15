import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FadeRise } from "@/components/home/fade-rise";
import { ProductDetails } from "@/components/product/ProductDetails";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { hasSupabase } from "@/lib/env";
import { normalizePublicImagePath } from "@/lib/utils";
import { getSiteSettings } from "@/features/settings/queries";
import {
  getProductBySlug,
  listPublishedSlugs,
  listRelatedProducts,
} from "@/features/products/queries";

/**
 * Product Detail screen — DESIGN.md §8, built from the Stitch export (project
 * 5487036220347946674, screen f2f1022b58004413b1ab39a68cff7c50): breadcrumb +
 * gallery/summary split, the warm-stone details band, then the "You may also
 * like" row. Navbar, Footer and the floating WhatsApp button come from the root
 * layout (DESIGN.md §5a).
 *
 * Phase 3.2 (owner wiring): the [slug] param is validated through the backend
 * query contract — getProductBySlug returns the published product or null
 * (unknown slugs → notFound()). Name, category, price/old price, availability,
 * description and specifications now render real catalogue data; the gallery
 * images and product JSON-LD remain for a later pass (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "FOSHAN — Product Detail",
  description:
    "Designed for quiet permanence, this piece balances architectural proportion with tactile warmth. Every curve is hand-tailored over a kiln-dried hardwood frame, offering deep, supportive seating suited to both private residences and executive lounges.",
};

// The segment opts into the documented blocking mode (instant = false) so
// unknown slugs render per request (Next 16 cacheComponents; the shared
// Navbar's usePathname cannot freeze in the fallback shell — docs/TASKS.md
// §7). generateStaticParams lists the published catalogue slugs.
export const instant = false;

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs();
  return slugs.map((slug) => ({ slug }));
}

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;

  // Without the Supabase environment the page keeps its Phase-2 placeholder
  // rendering (the established fallback pattern); with it, unknown slugs 404.
  if (!hasSupabase) {
    return (
      <main>
        <div className="mx-auto max-w-content px-6 py-10 lg:py-16">
          <FadeRise>
            <ProductInfo>
              <ProductGallery />
            </ProductInfo>
          </FadeRise>
        </div>
        <ProductDetails />
        <RelatedProducts />
      </main>
    );
  }

  const settings = await getSiteSettings();
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const related = await listRelatedProducts(product.categoryId, product.id, 4);

  // Real gallery list (Phase 3.4): product_images rows, normalised for
  // <Image>. `undefined` (no rows and no cover) keeps the static fallback
  // inside ProductGallery — a configured product never borrows another
  // piece's photos (audit rule), an unconfigured site keeps the Phase-2 look.
  const galleryImages =
    product.images.length > 0
      ? product.images.map((src) => ({
          src: normalizePublicImagePath(src),
          alt: product.name,
        }))
      : product.imageUrl
        ? [
            {
              src: normalizePublicImagePath(product.imageUrl),
              alt: product.name,
            },
          ]
        : undefined;

  return (
    <main>
      <div className="mx-auto max-w-content px-6 py-10 lg:py-16">
        <FadeRise>
          <ProductInfo
            product={product}
            whatsappNumber={settings?.whatsapp ?? null}
          >
            <ProductGallery images={galleryImages} />
          </ProductInfo>
        </FadeRise>
      </div>
      <ProductDetails product={product} />
      <RelatedProducts products={related} />
    </main>
  );
}
