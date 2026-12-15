import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

import { serverEnv } from "@/lib/env.server";
import { createSupabaseAdminClient } from "@/lib/supabase-server";

/**
 * Brevo webhook receiver (docs/API.md, INTEGRATIONS.md §3).
 *
 * Brevo does NOT sign webhooks (verified against Brevo docs, 2026-12-15), so
 * this handler layers the protections Brevo does support, in the owner's
 * order: (1) IP allowlist (official ingress ranges, env-overridable; fails
 * closed in production when unset), (2) constant-time bearer-token
 * comparison (BREVO_WEBHOOK_SECRET configured as a bearer auth on the Brevo
 * webhook), then validates the payload.
 *
 * Enquiry mapping uses the `X-Mailin-custom` header we set on every send
 * (the enquiry id) — no schema column was needed. Events update
 * enquiries.email_status (the workflow status stays manual, DESIGN.md §9);
 * every event writes a redacted audit row. Idempotent and monotonic: a
 * status already equal or further along the lifecycle is skipped. Recipient
 * binding: a payload that names an `email` must target the visitor's address
 * or the business inbox. IPs are parsed as strict canonical IPv4 (no hex,
 * whitespace or leading zeros). Unknown events/enquiries return 200 (no
 * retry storms); auth failures 401; transient database failures 500 (so
 * Brevo retries and events are not lost). NOTE: the first `x-forwarded-for`
 * hop is trusted; the deployment proxy must strip/overwrite inbound
 * X-Forwarded-For headers (Vercel does).
 */

const EVENT_TO_STATUS: Record<string, string> = {
  request: "sent",
  sent: "sent",
  delivered: "delivered",
  hard_bounce: "bounced",
  soft_bounce: "bounced",
  blocked: "bounced",
  spam: "spam_reported",
  complaint: "spam_reported",
  open: "engaged",
  opened: "engaged",
  click: "engaged",
  clicked: "engaged",
};

// Monotonic lifecycle: events may only advance status, never regress it.
const STATUS_RANK: Record<string, number> = {
  sent: 1,
  delivered: 2,
  engaged: 3,
  bounced: 3,
  spam_reported: 3,
};

const webhookEventSchema = z.object({
  event: z.string(),
  email: z.email().optional(),
  "message-id": z.string().optional(),
  "X-Mailin-custom": z.string().optional(),
  ts_epoch: z.number().optional(),
});

/** Constant-time comparison over fixed-length SHA-256 digests. */
function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a, "utf8").digest();
  const right = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(left, right);
}

/** Strict dotted-quad octet: no hex, signs, whitespace or leading zeros. */
const OCTET = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_PATTERN = new RegExp(`^${OCTET}(?:\\.${OCTET}){3}$`);

/** Parses a strict canonical IPv4 address to a uint32, or null. */
function parseIpv4(value: string): number | null {
  if (!IPV4_PATTERN.test(value)) return null;
  const parts = value.split(".").map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

/** Minimal IPv4 CIDR check for the documented Brevo ranges. */
function ipInRanges(ip: string, ranges: string[]): boolean {
  const ipValue = parseIpv4(ip);
  if (ipValue === null) return false;

  return ranges.some((range) => {
    const [cidr, bitsStr, ...extra] = range.split("/");
    if (extra.length > 0 || cidr === undefined || bitsStr === undefined) return false;
    if (!/^\d{1,2}$/.test(bitsStr)) return false;
    const bits = Number(bitsStr);
    if (bits > 32) return false;
    const base = parseIpv4(cidr);
    if (base === null) return false;
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (ipValue & mask) === (base & mask);
  });
}

function requestIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "";
}

export async function POST(req: Request): Promise<NextResponse> {
  // 1. IP allowlist (owner order: before the auth check). Local development
  //    (no proxy header) is allowed; an empty range list fails closed in
  //    production so misconfiguration never disables the check.
  const ip = requestIp(req);
  const ranges = serverEnv.BREVO_WEBHOOK_IPS.split(",")
    .map((r) => r.trim())
    .filter((r) => r.length > 0);
  const isLocal = ip === "" && process.env.NODE_ENV !== "production";
  if (!isLocal) {
    if (ranges.length === 0 || !ipInRanges(ip, ranges)) {
      console.log("[brevo-webhook] rejected by IP allowlist");
      return NextResponse.json({ ok: false }, { status: 401 });
    }
  }

  // 2. Constant-time bearer token check.
  if (!serverEnv.BREVO_WEBHOOK_SECRET) {
    console.log("[brevo-webhook] no BREVO_WEBHOOK_SECRET configured");
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const authorization = req.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  if (!safeEqual(token, serverEnv.BREVO_WEBHOOK_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // 3. Validate the event payload.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: true }); // unreadable → ack, no retry storm
  }
  const parsed = webhookEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }
  const event = parsed.data;

  const enquiryId = event["X-Mailin-custom"];
  if (!enquiryId || !z.string().uuid().safeParse(enquiryId).success) {
    // Unknown mapping → log identifier-free and ack (owner directive).
    console.log(`[brevo-webhook] event ${event.event} without valid enquiry id`);
    return NextResponse.json({ ok: true });
  }

  const targetStatus = EVENT_TO_STATUS[event.event];
  if (!targetStatus) {
    return NextResponse.json({ ok: true }); // tracked-noise events: ack only
  }

  try {
    const admin = createSupabaseAdminClient();

    // Idempotency + monotonicity: skip when the current status is already
    // equal or further along the lifecycle (equal terminal ranks mean the
    // first terminal event wins and is never overwritten).
    const { data: enquiry, error: enquiryError } = await admin
      .from("enquiries")
      .select("email_status, email")
      .eq("id", enquiryId)
      .maybeSingle();
    if (enquiryError) throw enquiryError;
    if (!enquiry) {
      return NextResponse.json({ ok: true }); // unknown enquiry → ack
    }

    // Recipient binding (security assessment M-3): when Brevo names the
    // recipient, it must be either the visitor's email or the business inbox
    // that received this enquiry's admin notification.
    if (event.email) {
      const recipient = event.email.trim().toLowerCase();
      const visitorEmail = enquiry.email?.trim().toLowerCase() ?? null;
      if (visitorEmail !== recipient) {
        const { data: settings, error: settingsError } = await admin
          .from("site_settings")
          .select("email")
          .eq("id", 1)
          .maybeSingle();
        if (settingsError) throw settingsError;
        const businessEmail = settings?.email?.trim().toLowerCase() ?? null;
        if (businessEmail !== recipient) {
          console.log("[brevo-webhook] event recipient mismatch");
          return NextResponse.json({ ok: true });
        }
      }
    }

    const currentRank = enquiry.email_status
      ? (STATUS_RANK[enquiry.email_status] ?? 0)
      : 0;
    const targetRank = STATUS_RANK[targetStatus] ?? 0;
    if (currentRank >= targetRank) {
      return NextResponse.json({ ok: true });
    }

    const { error: rpcError } = await admin.rpc("record_enquiry_event", {
      p_enquiry_id: enquiryId,
      p_action: `enquiry.email.${targetStatus}`,
      p_email_status: targetStatus,
    });
    if (rpcError) throw rpcError;

    return NextResponse.json({ ok: true });
  } catch (error) {
    // Unknown enquiry id (P0001 "Enquiry not found") → ack. Anything else
    // (transient DB failure) → 500 so Brevo retries and events are not lost.
    if (
      typeof error === "object" &&
      error !== null &&
      "message" in error &&
      String((error as { message: unknown }).message).includes("Enquiry not found")
    ) {
      return NextResponse.json({ ok: true });
    }
    console.log("[brevo-webhook] event processing failed");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
