/**
 * SiteSettings — the public business details of the single site_settings row.
 * Both the server queries and the static src/config/site.ts fallback conform
 * to this shape (owner directive, Phase 3.2).
 */

export type SiteSettings = {
  address: string | null;
  phone: string | null;
  email: string | null;
  hours: string | null;
  whatsapp: string | null;
};

/** Empty settings; the UI falls back to src/config/site.ts placeholders. */
export const EMPTY_SETTINGS: SiteSettings = {
  address: null,
  phone: null,
  email: null,
  hours: null,
  whatsapp: null,
};
