import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FadeRise } from "@/components/home/fade-rise";
import { ProductDetails } from "@/components/product/ProductDetails";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { SITE_BASE_URL } from "@/config/site";
import { hasSupabase } from "@/lib/env";
import { normalizePublicImagePath } from "@/lib/utils";
import { getSiteSettings } from "@/features/settings/queries";
import {
  getProductBySlug,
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
 * description and specifications render real catalogue data; Phase 6 adds
 * per-product generateMetadata (name/description/canonical) and Product
 * JSON-LD in the body (DESIGN §7).
 */

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product not found", robots: { index: false } };
  }

  return {
    title: product.name,
    description: product.description ?? undefined,
    alternates: { canonical: `${SITE_BASE_URL}/products/${product.slug}` },
  };
}

// The segment opts into the documented blocking mode (instant = false) so
// unknown slugs render per request (Next 16 cacheComponents; the shared
// Navbar's usePathname cannot freeze in the fallback shell — docs/TASKS.md
// §7). No generateStaticParams: the Vercel build container sees 0 DB rows,
// and Cache Components crashes when a params function returns no results —
// every slug now resolves on demand (Phase 13b).
export const instant = false;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

// schema.org availability for each catalogue value (real data — never
// hard-coded "InStock", which would be false markup for made-to-order rows).
const AVAILABILITY_BY_VALUE = {
  in_stock: "https://schema.org/InStock",
  made_to_order: "https://schema.org/MadeToOrder",
  out_of_stock: "https://schema.org/OutOfStock",
} as const;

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

  // Product structured data (Phase 6, DESIGN §7): real catalogue values only —
  // no price key for price-on-request pieces. Serialized with `<` escaped so
  // no value can break out of the script element (AGENTS §13).
  const productUrl = `${SITE_BASE_URL}/products/${product.slug}`;
  const rawImage = product.images[0] ?? product.imageUrl;
  const image = rawImage
    ? new URL(normalizePublicImagePath(rawImage), SITE_BASE_URL).toString()
    : undefined;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(product.description ? { description: product.description } : {}),
    ...(product.categoryName ? { category: product.categoryName } : {}),
    ...(image ? { image } : {}),
    brand: { "@type": "Brand", name: "Foshan Furniture" },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "KES",
      ...(product.price !== null ? { price: product.price } : {}),
      ...(product.availability
        ? { availability: AVAILABILITY_BY_VALUE[product.availability] }
        : {}),
    },
  };

  // Real gallery list (Phase 3.4): product_images rows, normalised for
  // <Image>. A configured product renders ONLY its own photos — a product
  // with one image shows one, and a product with none gets the neutral "No
  // image" panel (Phase 13p: the static Phase-2 set must never appear on a
  // real product page; only the `!hasSupabase` placeholder branch below may
  // use it).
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
        : [];

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
