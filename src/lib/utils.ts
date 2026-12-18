export { cn } from "cn";

/**
 * Normalises a database image path for <Image src>: seed/product_images
 * paths are stored without a leading slash ("images/x.webp"); the public
 * directory serves them at "/images/x.webp". Absolute URLs pass through.
 */
export function normalizePublicImagePath(path: string): string {
  const trimmed = path.trim();
  if (trimmed.length === 0) return "";
  if (trimmed.startsWith("/") || /^https?:\/\//.test(trimmed)) return trimmed;
  return `/${trimmed}`;
}

/**
 * Formats a phone number for WhatsApp wa.me links: strips all non-digit
 * characters and turns a local Kenyan leading "0" (e.g. "0738613981") into
 * the international "254" prefix ("254738613981"). Numbers already starting
 * with "254" or any other country code pass through as-is. Returns "" when
 * the input contains no digits.
 */
export function formatWhatsAppNumber(num: string): string {
  const digits = num.replace(/\D/g, "");
  if (digits.length === 0) return "";
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  return digits;
}
