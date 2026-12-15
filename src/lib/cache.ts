import { revalidateTag } from "next/cache";

/**
 * Tag invalidation helper. Next 16.5 requires the cacheLife profile argument
 * (the single-argument form is deprecated at runtime): `{ expire: 0 }`
 * expires the tag immediately, per the installed Next docs.
 */
export function invalidateTag(tag: string): void {
  revalidateTag(tag, { expire: 0 });
}
