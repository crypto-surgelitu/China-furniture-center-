import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase-server";
import { requireStaff } from "@/server/auth";
import type { AdminEnquiry, EnquiryStatus } from "./types";

/**
 * Staff-only enquiry reads (docs/API.md §11). The caller (a server page or
 * action) must pass a verified staff user from requireStaff(); the query
 * itself also runs under the session client, so RLS staff policies apply as
 * a second line of defence.
 */

const adminEnquiryRowSchema = z.object({
  id: z.uuid(),
  product_id: z.uuid().nullable(),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string(),
  message: z.string(),
  interest: z.string().nullable(),
  status: z.enum(["new", "contacted", "closed"]),
  email_status: z
    .enum(["sent", "delivered", "bounced", "spam_reported", "engaged"])
    .nullable(),
  created_at: z.string(),
});

export async function listAdminEnquiries(options: {
  status?: EnquiryStatus;
  limit?: number;
}): Promise<AdminEnquiry[]> {
  const staff = await requireStaff();
  if (!staff.ok) return [];

  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("enquiries")
    .select(
      "id, product_id, name, email, phone, message, interest, status, email_status, created_at",
    )
    .order("created_at", { ascending: false });

  if (options.status) query = query.eq("status", options.status);
  if (options.limit) query = query.limit(options.limit);

  const { data, error } = await query;
  if (error || !data) return [];

  const enquiries: AdminEnquiry[] = [];
  for (const item of data) {
    const parsed = adminEnquiryRowSchema.safeParse(item);
    if (!parsed.success) continue;
    const row = parsed.data;
    enquiries.push({
      id: row.id,
      productId: row.product_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      message: row.message,
      interest: row.interest,
      status: row.status,
      emailStatus: row.email_status,
      createdAt: row.created_at,
    });
  }

  return enquiries;
}
