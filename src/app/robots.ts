import type { MetadataRoute } from "next";

import { SITE_BASE_URL } from "@/config/site";

/**
 * robots.txt (Phase 6, Next.js metadata routes). The admin panel and API
 * routes stay out of the index; everything else is crawlable and points at
 * the dynamic sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api"],
    },
    sitemap: `${SITE_BASE_URL}/sitemap.xml`,
  };
}
