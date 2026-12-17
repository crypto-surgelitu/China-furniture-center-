import type { MetadataRoute } from "next";

import { SITE_BASE_URL } from "@/config/site";
import { listPublishedSlugs } from "@/features/products/queries";

/**
 * Dynamic sitemap (Phase 6, Next.js metadata routes — no extra package).
 * Static screens plus every published product slug from the public read
 * contract (`listPublishedSlugs` is uncapped, unlike `getProducts` which the
 * query layer limits to 50 rows). Product entries carry no `lastModified`:
 * the domain `Product` contract exposes `createdAt` but no `updatedAt`
 * (recorded in docs/TASKS.md) — sitemap entries are valid without it.
 */

const STATIC_ROUTES = ["/", "/collections", "/about", "/contact", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_BASE_URL}${path === "/" ? "/" : path}`,
  }));

  const slugs = await listPublishedSlugs();
  const productEntries: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url: `${SITE_BASE_URL}/products/${slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...productEntries];
}
