import type { MetadataRoute } from "next";

import { SITE_BASE_URL } from "@/config/site";
import { getCategories } from "@/features/categories/queries";
import { listPublishedSlugs } from "@/features/products/queries";

/**
 * Dynamic sitemap (Phase 6, Next.js metadata routes — no extra package).
 * Static screens, every category, and every published product slug from the
 * public read contracts.
 *
 * Product slugs come from `listPublishedSlugs` — the uncapped build-time
 * helper, not `getProducts` which the query layer limits to 50 rows (a list
 * read cannot serve "every product"). Categories come from `getCategories`,
 * the public read behind the shared nav and the collections toolbar.
 *
 * Entries carry no `lastModified`: neither the `Product` nor the `Category`
 * domain contract exposes `updatedAt` (recorded in docs/TASKS.md) — sitemap
 * entries are valid without it. Only the product entries take the Phase 6
 * owner brief's changeFrequency/priority; the static and category entries stay
 * at the sitemap defaults because no owner value was specified for them
 * (AGENTS.md §2.4 — nothing invented).
 *
 * Phase 13e: category URLs added — `/collections/[category]` was missing from
 * the sitemap entirely. That route resolves every category slug, sub-categories
 * included, and 404s only on unknown ones, so each row is a real crawlable URL
 * and not a soft 404.
 *
 * Two constraints that are NOT code problems here, both recorded in
 * docs/TASKS.md:
 *
 * 1. This route is prerendered at BUILD time and cannot be made request-bound
 *    under `cacheComponents: true`. Next 16.5.1 rejects both escapes —
 *    `export const instant` (metadata routes are excluded) and
 *    `export const dynamic = "force-dynamic"` ("Route segment config \"dynamic\"
 *    is not compatible with nextConfig.cacheComponents").
 * 2. Because of that, the sitemap reflects whatever the build environment can
 *    read. As of Phase 13e the public role exposes 3 categories and 0 products
 *    (verified: `products.select("slug")` -> count 0, error null), so product
 *    URLs are absent until that data-side gap is closed. The code below is
 *    correct and will emit them with no change once products are visible.
 */

const STATIC_ROUTES = [
  "/",
  "/collections",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_BASE_URL}${path === "/" ? "/" : path}`,
  }));

  const categories = await getCategories();
  const productSlugs = await listPublishedSlugs();

  const categoryEntries: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${SITE_BASE_URL}/collections/${category.slug}`,
  }));

  const productEntries: MetadataRoute.Sitemap = productSlugs.map((slug) => ({
    url: `${SITE_BASE_URL}/products/${slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
