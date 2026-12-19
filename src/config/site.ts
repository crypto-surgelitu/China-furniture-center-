import { env } from "@/lib/env";

/**
 * Canonical public origin for metadata, sitemap, robots and JSON-LD (Phase 6).
 * NEXT_PUBLIC_SITE_URL wins when configured (read only through src/lib/env.ts,
 * AGENTS §7); otherwise the owner's production domain. Trailing slashes are
 * stripped so `${SITE_BASE_URL}/path` never doubles the slash.
 *
 * Phase 13h: the fallback was the placeholder `https://foshanfurniture.com`,
 * which leaked into canonical URLs, og:url, robots.txt's Sitemap line and every
 * JSON-LD `url` whenever the env var was unset (it was unset on Vercel until
 * recently). It is now the real canonical domain so no code path can ever emit
 * the placeholder.
 */
export const SITE_BASE_URL = (
  env.NEXT_PUBLIC_SITE_URL || "https://chinafurniturecenter.com"
).replace(/\/+$/, "");

export const siteConfig = {
  // Client-safe fallback. Server components override these values via props
  // fetched from site_settings (Phase 3.2 wiring); the bracketed placeholders
  // remain until the owner supplies real business values (Phase 3.3).
  name: "Foshan Furniture Industry Limited",
  description: "A luxury, editorial, enquiry-led furniture catalogue.",
  url: "http://localhost:3000",
  navLinks: [
    { label: "Home", href: "/" },
    { label: "Home Furniture", href: "/collections/home" },
    { label: "Office Furniture", href: "/collections/office" },
    { label: "Outdoor & More", href: "/collections/outdoor" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  companyProfile:
    "Founded in 2012 in Mombasa, Kenya, Foshan Furniture Industry Limited is an integrated furniture company specializing in design, manufacturing, and sales. The company offers end-to-end solutions from product development to finished delivery. Serving the Kenyan market and drawing on the furniture industry resources of Foshan, it continuously strengthens its design and manufacturing capabilities and is committed to delivering consistent quality and professional service to its customers.",
  // Short brand line for the footer — the approved Stitch Home export's own
  // footer copy (a trimmed variant of the DESIGN.md §1a profile).
  footerProfile:
    "Founded in 2012 in Mombasa, Kenya, Foshan Furniture Industry Limited specializes in furniture design, manufacturing, and sales.",
  contact: {
    address: "[ADDRESS HERE]",
    phone: "[PHONE HERE]",
    email: "[EMAIL HERE]",
    // Owner sets NEXT_PUBLIC_WHATSAPP_NUMBER (digits only, E.164) before launch.
    // Read through src/lib/env.ts (AGENTS.md §7); falls back to the DESIGN.md
    // §11 placeholder so the build never breaks while the number is still
    // pending. WhatsAppButton/ProductInfo strip non-digits and skip values with
    // none, so the placeholder never produces a recipient-less wa.me link —
    // with no digits anywhere the WhatsApp CTA is not rendered (Phase 3.4 QA).
    whatsapp: env.NEXT_PUBLIC_WHATSAPP_NUMBER || "[WHATSAPP HERE]",
    hours: "[HOURS HERE]",
  },
  socials: {
    facebook: "[FACEBOOK URL HERE]",
    instagram: "[INSTAGRAM URL HERE]",
    linkedin: "[LINKEDIN URL HERE]",
  },
} as const;
