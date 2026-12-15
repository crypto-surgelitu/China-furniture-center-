import { z } from "zod";

/**
 * Site settings contracts — mirror the single-row site_settings table
 * (id = 1, typed columns, boundary checks from Phase 3.1). Public read is
 * intentional (footer/Contact/WhatsApp); writes are staff-only.
 */

const optionalEmail = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.email().max(254).nullable().optional(),
);

export const siteSettingsSchema = z.object({
  address: z.string().trim().max(300).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: optionalEmail,
  hours: z.string().trim().max(500).nullable().optional(),
  whatsapp: z.string().trim().max(30).nullable().optional(),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
