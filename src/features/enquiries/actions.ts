"use server";

import { z } from "zod";

import { failure, success, type ActionResult } from "@/lib/result";
import {
  enquiryInputSchema,
  enquiryStatusSchema,
  type EnquiryInput,
} from "./schemas";
import type { AdminEnquiry } from "./types";

/**
 * Public enquiry submission + staff status updates + staff delete + the staff
 * enquiry list (docs/API.md §3/§5/§7). Enquiries are created only by
 * submitEnquiry — there is no admin create action.
 *
 * submitEnquiry is the only anonymous write surface:
 * 1. Zod validation (the DB checks are the backstop),
 * 2. the security-definer insert_enquiry RPC — forces status 'new',
 *    verifies a published product reference, applies the rate-limit trigger
 *    and writes the redacted audit row in one transaction,
 * 3. Brevo emails best-effort — a mail failure never fails the enquiry.
 *
 * Server-only modules are imported dynamically inside the action bodies:
 * this module is imported by a client component (EnquiryForm), and the
 * client bundle must never see next/headers or next/cache.
 */

export type SubmitEnquiryResult = ActionResult<{ enquiryId: string | null }>;

async function loadServerModules() {
  const [supabase, envServer, cache, settingsQueries, brevo, auth, enquiriesQueries] =
    await Promise.all([
      import("@/lib/supabase-server"),
      import("@/lib/env.server"),
      import("@/lib/cache"),
      import("@/features/settings/queries"),
      import("@/lib/brevo"),
      import("@/server/auth"),
      import("./queries"),
    ]);
  return {
    createSupabaseServerClient: supabase.createSupabaseServerClient,
    createSupabaseAdminClient: supabase.createSupabaseAdminClient,
    hasServiceRoleKey: envServer.hasServiceRoleKey,
    invalidateTag: cache.invalidateTag,
    getSiteSettings: settingsQueries.getSiteSettings,
    sendEnquiryEmails: brevo.sendEnquiryEmails,
    requireStaff: auth.requireStaff,
    listAdminEnquiries: enquiriesQueries.listAdminEnquiries,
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

export async function submitEnquiry(
  input: EnquiryInput,
): Promise<SubmitEnquiryResult> {
  // Honeypot: bots that fill the hidden field get a silent success.
  if (typeof input?.website === "string" && input.website.length > 0) {
    return success({ enquiryId: null });
  }

  const parsed = enquiryInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Please check your details and try again.",
      zodFieldErrors(parsed.error),
    );
  }
  const data = parsed.data;

  const {
    createSupabaseServerClient,
    createSupabaseAdminClient,
    hasServiceRoleKey,
    invalidateTag,
    getSiteSettings,
    sendEnquiryEmails,
  } = await loadServerModules();

  let productName: string | null = null;
  if (data.productId) {
    const supabase = await createSupabaseServerClient();
    const { data: product } = await supabase
      .from("products")
      .select("name, status")
      .eq("id", data.productId)
      .maybeSingle();
    if (!product || product.status !== "published") {
      return failure("NOT_FOUND", "The selected product is no longer available.");
    }
    productName = product.name;
  }

  const supabase = await createSupabaseServerClient();

  // The insert runs through the security-definer RPC: anon has no SELECT
  // grant on enquiries (by design), so a plain insert().select() would fail.
  // The function validates, forces status 'new', applies the rate-limit
  // trigger and writes the redacted audit row in one transaction.
  const { data: insertedId, error } = await supabase.rpc("insert_enquiry", {
    p_name: data.name,
    p_email: data.email ?? null,
    p_phone: data.phone,
    p_message: data.message,
    p_interest: data.interest ?? null,
    p_product_id: data.productId ?? null,
  });

  if (error || typeof insertedId !== "string") {
    const message = error?.message ?? "";
    if (message.includes("Too many enquiries")) {
      return failure(
        "RATE_LIMITED",
        "Too many enquiries. Please wait 10 minutes or contact us directly.",
      );
    }
    if (message.includes("Product not found")) {
      return failure("NOT_FOUND", "The selected product is no longer available.");
    }
    if (message.startsWith("Invalid")) {
      return failure("VALIDATION", "Please check your details and try again.");
    }
    return failure("INTERNAL", "Your enquiry could not be sent.");
  }

  const enquiryId = insertedId;

  // Best-effort emails; a mail failure never fails the enquiry.
  let sentToProvider = false;
  try {
    const settings = await getSiteSettings();
    const result = await sendEnquiryEmails(
      {
        enquiryId,
        name: data.name,
        phone: data.phone,
        email: data.email ?? null,
        message: data.message,
        interest: data.interest ?? null,
        productName,
      },
      settings,
    );
    sentToProvider = result.adminMessageId !== null;
  } catch {
    // Provider errors are logged inside brevo.ts without personal data.
  }

  // Record the provider acceptance (service-role RPC; skipped in mock mode
  // or when the key is not configured — the webhook then sets real statuses).
  if (sentToProvider && hasServiceRoleKey) {
    try {
      const admin = createSupabaseAdminClient();
      await admin.rpc("record_enquiry_event", {
        p_enquiry_id: enquiryId,
        p_action: "enquiry.email.sent",
        p_email_status: "sent",
      });
    } catch {
      // Audit failure must never fail the enquiry.
    }
  }

  invalidateTag("admin-enquiries");

  return success({ enquiryId });
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: z.infer<typeof enquiryStatusSchema>,
): Promise<ActionResult<{ status: string }>> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = z
    .object({ enquiryId: z.uuid(), status: enquiryStatusSchema })
    .safeParse({ enquiryId, status });
  if (!parsed.success) {
    return failure("VALIDATION", "Invalid enquiry input.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("enquiries")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.enquiryId)
    .select("id")
    .maybeSingle();

  if (error) return failure("INTERNAL", "The status could not be changed.");
  if (!data) return failure("NOT_FOUND", "Enquiry not found.");

  // The audit row is written by the DB trigger (attributed, transactional,
  // status values only) — no separate audit call here.

  invalidateTag("admin-enquiries");

  return success({ status: parsed.data.status });
}

export type GetEnquiriesResult = ActionResult<AdminEnquiry[]>;

/**
 * Staff-only enquiry list for the admin dashboard (Phase 3.4 owner contract).
 * The read implementation stays in listAdminEnquiries() (queries.ts): it
 * re-checks requireStaff() and validates every row with Zod before mapping.
 * Server actions are normally reserved for mutations (AGENTS.md §8); this is
 * a thin staff-gated read adapter for the admin client — recorded in
 * docs/DECISIONS.md. There is no input to validate; the output boundary is
 * validated by the query's row schema.
 */
export async function getEnquiries(): Promise<GetEnquiriesResult> {
  const { requireStaff, listAdminEnquiries } = await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  return success(await listAdminEnquiries({}));
}

export type DeleteEnquiryResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Staff-only enquiry deletion (Phase 9.6c) — purge spam from the inbox.
 *
 * Runs through the session client so RLS is the backstop:
 * `enquiries_staff_delete` (FOR DELETE TO authenticated USING is_staff()) plus
 * the matching table grant. The service-role client is never used. Deleting is
 * confined to this admin action; `submitEnquiry` and the insert_enquiry RPC
 * remain the only inbound path.
 *
 * Returns `{ success: true }` only when a row was actually deleted — a
 * missing row or an RLS/privilege refusal returns an error, never success.
 */
export async function deleteEnquiry(id: string): Promise<DeleteEnquiryResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return { success: false, error: staff.error.message };

  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) {
    return { success: false, error: "Invalid enquiry." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("enquiries")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();

  if (error) {
    return { success: false, error: "The enquiry could not be deleted." };
  }
  if (!data) {
    return { success: false, error: "Enquiry not found." };
  }

  // The dashboard re-reads listAdminEnquiries() per request (no cache tag of
  // its own); these tags cover any cached enquiries readers and mirror the
  // status-update invalidation.
  invalidateTag("admin-enquiries");
  invalidateTag("enquiries");

  return { success: true };
}
