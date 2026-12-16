/**
 * Central staff-authorization guards (ARCHITECTURE.md §9, AGENTS.md §8).
 *
 * Every admin server action and admin page calls requireStaff() /
 * requireOwner() itself. Middleware is a convenience gate for unauthenticated
 * visitors — it is never the only authorization check. The staff flag is read
 * from the admin_users table (and its RLS policy), never trusted from the
 * client.
 */

import { createSupabaseServerClient } from "@/lib/supabase-server";
import { failure, success, type ActionResult } from "@/lib/result";

export type StaffUser = {
  id: string;
  email: string;
  role: "owner" | "admin";
};

/**
 * Signed-in Supabase user mapped to an ACTIVE admin_users row, WITHOUT the
 * AAL2 requirement.
 *
 * Only the TOTP elevation step (verifyTotp) may use this: it runs while the
 * session is still AAL1, which requireStaff() correctly rejects. Every other
 * caller must use requireStaff() instead.
 */
export async function requireStaffSession(): Promise<ActionResult<StaffUser>> {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return failure("UNAUTHENTICATED", "Sign in to continue.");
  }

  // admin_users RLS lets staff read their own row; a non-staff user gets no
  // row back, so the guard and the database agree on who is staff.
  const { data: staffRow } = await supabase
    .from("admin_users")
    .select("id, email, role, is_active")
    .eq("id", user.id)
    .single();

  if (!staffRow || !staffRow.is_active) {
    return failure("FORBIDDEN", "Staff access required.");
  }

  const role: StaffUser["role"] =
    staffRow.role === "owner" ? "owner" : "admin";

  return success({
    id: staffRow.id,
    email: staffRow.email,
    role,
  });
}

export async function requireStaff(): Promise<ActionResult<StaffUser>> {
  const staff = await requireStaffSession();
  if (!staff.ok) return staff;

  const supabase = await createSupabaseServerClient();

  // ⚠️ TEMPORARY BYPASS FOR INITIAL TOTP ENROLLMENT - OWNER MUST REVERT
  // See docs/ADMIN-SETUP.md for enrollment steps
  const BYPASS_AAL2_TEMPORARILY = true;
  // Fail closed in production so an un-reverted local bypass cannot ship.
  const bypassAal2 =
    BYPASS_AAL2_TEMPORARILY && process.env.NODE_ENV !== "production";

  // Staff accounts require TOTP MFA (AGENTS.md §8): an AAL1 password-only
  // session fails closed unless the temporary bypass above is active.
  const { data: assurance } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!bypassAal2 && assurance?.currentLevel !== "aal2") {
    return failure("UNAUTHENTICATED", "MFA verification is required.");
  }

  return staff;
}

export async function requireOwner(): Promise<ActionResult<StaffUser>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  if (staff.data.role !== "owner") {
    return failure("FORBIDDEN", "Owner access required.");
  }
  return staff;
}
