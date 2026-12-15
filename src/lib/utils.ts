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
