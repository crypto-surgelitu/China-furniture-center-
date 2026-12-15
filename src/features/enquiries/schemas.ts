import { z } from "zod";

/**
 * Enquiry contracts — mirror the Phase 3.1 database exactly: name 1–120,
 * optional email (3–254, format), required phone 7–30, message 1–3000,
 * optional interest <= 200. The rate limit is enforced server-side by the
 * database trigger on two canonical keys — the last nine phone digits and,
 * when supplied, the normalised email address — never accepted from the
 * client.
 */

const optionalEmail = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.email().min(3).max(254).nullable().optional(),
);

export const enquiryInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number is required.")
    .max(30),
  email: optionalEmail,
  message: z.string().trim().min(1, "Message is required.").max(3000),
  interest: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional(),
  productId: z.uuid().optional(),
  // Honeypot: must stay empty (docs/API.md §3).
  website: z.string().max(0).optional(),
});

export const enquiryStatusSchema = z.enum(["new", "contacted", "closed"]);

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;
