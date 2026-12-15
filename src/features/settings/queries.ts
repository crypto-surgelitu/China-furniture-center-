import { unstable_cache } from "next/cache";
import { z } from "zod";

import { hasSupabase } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase-server";
import type { SiteSettings } from "./types";

/**
 * Public settings read (docs/API.md §8): the single site_settings row.
 * RLS grants anonymous select. Cached with the `settings` tag (Next
 * unstable_cache) so prerendering works under cacheComponents and
 * updateSiteSettings invalidates it. Returns null when unconfigured or
 * unreadable so the UI falls back to src/config/site.ts placeholders.
 */

const settingsRowSchema = z.object({
  id: z.number(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  hours: z.string().nullable(),
  whatsapp: z.string().nullable(),
});

const cachedSiteSettings = unstable_cache(
  async (): Promise<SiteSettings | null> => {
    try {
      const supabase = createSupabasePublicClient();
      const { data, error } = await supabase
        .from("site_settings")
        .select("id, address, phone, email, hours, whatsapp")
        .eq("id", 1)
        .maybeSingle();

      if (error || !data) return null;

      const parsed = settingsRowSchema.safeParse(data);
      if (!parsed.success) return null;

      return {
        address: parsed.data.address,
        phone: parsed.data.phone,
        email: parsed.data.email,
        hours: parsed.data.hours,
        whatsapp: parsed.data.whatsapp,
      };
    } catch {
      return null;
    }
  },
  ["site-settings"],
  { tags: ["settings"] },
);

export async function getSiteSettings(): Promise<SiteSettings | null> {
  if (!hasSupabase) return null;
  return cachedSiteSettings();
}
