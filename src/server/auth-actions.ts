"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { failure, type ActionResult } from "@/lib/result";

/**
 * Staff auth actions (docs/API.md §4). Supabase Auth manages the session;
 * @supabase/ssr persists it in httpOnly, SameSite=lax cookies (owner decision:
 * no Lucia — deprecated; recorded in docs/TASKS.md §7). One generic failure
 * message for every sign-in error: no account enumeration. Passwords are
 * never logged.
 *
 * Server-only modules are imported dynamically inside the action bodies:
 * this module is imported by the admin login page (client component).
 */

const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

export async function signIn(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return failure("VALIDATION", "Enter a valid email and password.");
  }

  const { createSupabaseServerClient } = await import("@/lib/supabase-server");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return failure("UNAUTHENTICATED", "Invalid email or password.");
  }

  // Staff accounts require TOTP MFA (AGENTS.md §8): a password-only session
  // must not reach the dashboard.
  const { data: assurance } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    await supabase.auth.signOut();
    return failure("UNAUTHENTICATED", "MFA verification is required.");
  }

  // The session must map to an ACTIVE admin_users row — an authenticated
  // account without a staff row is not staff.
  const { data: staffRow } = await supabase
    .from("admin_users")
    .select("id, is_active")
    .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "")
    .maybeSingle();
  if (!staffRow || !staffRow.is_active) {
    await supabase.auth.signOut();
    return failure("UNAUTHENTICATED", "Invalid email or password.");
  }

  redirect("/admin/dashboard");
}

export async function signOut(): Promise<void> {
  const { createSupabaseServerClient } = await import("@/lib/supabase-server");
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
