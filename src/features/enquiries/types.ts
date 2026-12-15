import type { Tables } from "@/types/database";
import type { enquiryStatusSchema } from "./schemas";
import type { z } from "zod";

export type EnquiryRow = Tables<"enquiries">;

export type EnquiryStatus = z.infer<typeof enquiryStatusSchema>;

export type EmailStatus =
  | "sent"
  | "delivered"
  | "bounced"
  | "spam_reported"
  | "engaged";

/** Admin list item (PII stays on the server; staff-only query). */
export type AdminEnquiry = {
  id: string;
  productId: string | null;
  name: string;
  email: string | null;
  phone: string;
  message: string;
  interest: string | null;
  status: EnquiryStatus;
  emailStatus: EmailStatus | null;
  createdAt: string;
};
