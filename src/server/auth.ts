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
 * Signed-in Supabase user mapped to an ACTIVE admin_users row.
 *
 * Shared by requireStaff() and the TOTP elevation step (verifyTotp), which
 * runs while the session is still AAL1.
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

/**
 * Staff gate for every admin page and every admin server action.
 *
 * Admin login is password-only (owner decision, 2026-12-17 — see
 * docs/DECISIONS.md): any valid session mapped to an active admin_users row
 * is accepted, without an AAL2/TOTP assurance check.
 */
export async function requireStaff(): Promise<ActionResult<StaffUser>> {
  return requireStaffSession();
}

export async function requireOwner(): Promise<ActionResult<StaffUser>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  if (staff.data.role !== "owner") {
    return failure("FORBIDDEN", "Owner access required.");
  }
  return staff;
}
