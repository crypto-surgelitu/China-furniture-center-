import { z } from "zod";

import { serverEnv } from "@/lib/env.server";
import type { SiteSettings } from "@/features/settings/types";

/**
 * Brevo transactional email (INTEGRATIONS.md §3). Server-only module: never
 * imported by client components. Verified against Brevo's API (2026-12-15):
 * POST https://api.brevo.com/v3/smtp/email with an `api-key` header; the
 * `headers` map carries `X-Mailin-custom` (= enquiry id), which Brevo echoes
 * in every webhook event for this message; a 201 returns `{ messageId }`.
 *
 * Sending requires BREVO_SENDER_EMAIL (the verified business sender —
 * INTEGRATIONS.md §3.2) plus BREVO_API_KEY; otherwise the module mock-logs
 * identifiers only. Failure policy: callers wrap the send in try/catch — a
 * mail failure never fails the enquiry. Logs contain only ids and provider
 * status codes, never names, addresses or message bodies (AGENTS.md §8).
 */

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const BUSINESS_NAME = "Foshan Furniture Industry Limited";

const brevoResponseSchema = z.object({
  messageId: z.string().optional(),
});

export type EnquiryEmail = {
  enquiryId: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  interest: string | null;
  productName: string | null;
};

/** HTML-escapes untrusted enquiry fields before they enter email bodies. */
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sendMock(kind: "admin" | "customer", enquiryId: string): string | null {
  // Mock mode (no key/sender/recipient): log identifiers only, never PII.
  console.log(
    `[brevo mock] would send ${kind} notification for enquiry ${enquiryId}`,
  );
  return null;
}

async function sendOne(payload: {
  toEmail: string;
  replyToEmail: string;
  subject: string;
  html: string;
  text: string;
  tag: "enquiry-admin" | "enquiry-customer";
  enquiryId: string;
}): Promise<string | null> {
  if (!serverEnv.BREVO_API_KEY || !serverEnv.BREVO_SENDER_EMAIL) {
    return sendMock(
      payload.tag === "enquiry-admin" ? "admin" : "customer",
      payload.enquiryId,
    );
  }

  const response = await fetch(BREVO_ENDPOINT, {
    method: "POST",
    headers: {
      "api-key": serverEnv.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: BUSINESS_NAME, email: serverEnv.BREVO_SENDER_EMAIL },
      to: [{ email: payload.toEmail, name: BUSINESS_NAME }],
      replyTo: { email: payload.replyToEmail },
      subject: payload.subject,
      htmlContent: payload.html,
      textContent: payload.text,
      tags: [payload.tag],
      headers: { "X-Mailin-custom": payload.enquiryId },
    }),
  });

  if (!response.ok) {
    console.log(
      `[brevo] ${payload.tag} failed with status ${response.status}`,
    );
    return null;
  }

  const body: unknown = await response.json();
  const parsed = brevoResponseSchema.safeParse(body);
  if (!parsed.success || !parsed.data.messageId) {
    console.log(`[brevo] ${payload.tag} returned no messageId`);
    return null;
  }

  return parsed.data.messageId;
}

/**
 * Sends the admin notification and the customer confirmation. Best-effort:
 * throws on network errors only; callers catch and continue.
 *
 * - Admin notification: to the business inbox, reply-to the visitor when an
 *   email exists, otherwise the business inbox.
 * - Customer confirmation: to the visitor (only when an email exists),
 *   reply-to the business inbox.
 */
export async function sendEnquiryEmails(
  enquiry: EnquiryEmail,
  settings: SiteSettings | null,
): Promise<{ adminMessageId: string | null; customerMessageId: string | null }> {
  const businessEmail = settings?.email ?? null;

  // Without a confirmed business inbox there is nowhere to notify — skip
  // (mock-log) rather than call the provider with a bracketed placeholder.
  if (businessEmail === null || businessEmail.startsWith("[")) {
    return {
      adminMessageId: sendMock("admin", enquiry.enquiryId),
      customerMessageId: enquiry.email
        ? sendMock("customer", enquiry.enquiryId)
        : null,
    };
  }

  const name = escapeHtml(enquiry.name);
  const phone = escapeHtml(enquiry.phone);
  const message = escapeHtml(enquiry.message);
  const email = enquiry.email ? escapeHtml(enquiry.email) : "—";
  const product = enquiry.productName
    ? escapeHtml(enquiry.productName)
    : null;
  const interest = enquiry.interest ? escapeHtml(enquiry.interest) : null;

  const productText = product ? `\nProduct: ${product}` : "";
  const interestText = interest ? `\nInterest: ${interest}` : "";

  const adminText = `New enquiry received.\nName: ${enquiry.name}\nPhone: ${enquiry.phone}\nEmail: ${enquiry.email ?? "—"}${productText}${interestText}\n\n${enquiry.message}`;
  const adminHtml = `<p>New enquiry received.</p><p><strong>Name:</strong> ${name}<br/><strong>Phone:</strong> ${phone}<br/><strong>Email:</strong> ${email}</p>${product ? `<p><strong>Product:</strong> ${product}</p>` : ""}${interest ? `<p><strong>Interest:</strong> ${interest}</p>` : ""}<p>${message}</p>`;

  const customerText = `Thank you for your enquiry. Our showroom team will contact you shortly.\n\nYour message: ${enquiry.message}`;
  const customerHtml = `<p>Thank you for your enquiry. Our showroom team will contact you shortly.</p><p>${message}</p>`;

  const adminMessageId = await sendOne({
    toEmail: businessEmail,
    replyToEmail: enquiry.email ?? businessEmail,
    subject: "New showroom enquiry",
    html: adminHtml,
    text: adminText,
    tag: "enquiry-admin",
    enquiryId: enquiry.enquiryId,
  });

  let customerMessageId: string | null = null;
  if (enquiry.email) {
    customerMessageId = await sendOne({
      toEmail: enquiry.email,
      replyToEmail: businessEmail,
      subject: "We received your enquiry",
      html: customerHtml,
      text: customerText,
      tag: "enquiry-customer",
      enquiryId: enquiry.enquiryId,
    });
  }

  return { adminMessageId, customerMessageId };
}
