"use server";

import { z } from "zod";

import { failure, success, type ActionResult } from "@/lib/result";
import { siteSettingsSchema, type SiteSettingsInput } from "./schemas";

/**
 * Staff settings update (docs/API.md §8). The single row (id = 1) is
 * update-only; the staff RLS policy and the audit trigger (redacted) enforce
 * attribution. Revalidates the `settings` tag so the footer/Contact refresh.
 *
 * Server-only modules are imported dynamically inside the action body so a
 * future admin client page never pulls next/headers or next/cache into the
 * client bundle.
 */

async function loadServerModules() {
  const [supabase, cache, auth] = await Promise.all([
    import("@/lib/supabase-server"),
    import("@/lib/cache"),
    import("@/server/auth"),
  ]);
  return {
    createSupabaseServerClient: supabase.createSupabaseServerClient,
    invalidateTag: cache.invalidateTag,
    requireStaff: auth.requireStaff,
  };
}

function zodFieldErrors(
  error: z.ZodError,
): Record<string, string[]> | undefined {
  const entries = Object.entries(error.flatten().fieldErrors).filter(
    (entry): entry is [string, string[]] => Array.isArray(entry[1]),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export async function updateSiteSettings(
  input: SiteSettingsInput,
): Promise<ActionResult<null>> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Please check the settings values.",
      zodFieldErrors(parsed.error),
    );
  }
  const s = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("site_settings")
    .update({
      ...(s.address !== undefined ? { address: s.address ?? null } : {}),
      ...(s.phone !== undefined ? { phone: s.phone ?? null } : {}),
      ...(s.email !== undefined ? { email: s.email ?? null } : {}),
      ...(s.hours !== undefined ? { hours: s.hours ?? null } : {}),
      ...(s.whatsapp !== undefined ? { whatsapp: s.whatsapp ?? null } : {}),
    })
    .eq("id", 1)
    .select("id")
    .maybeSingle();

  if (error) {
    return failure("INTERNAL", "The settings could not be saved.");
  }
  if (!data) {
    return failure("NOT_FOUND", "The settings row does not exist.");
  }

  invalidateTag("settings");

  return success(null);
}
