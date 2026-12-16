import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/features/products/types";

import { normalizePublicImagePath } from "@/lib/utils";

import { AdminCard } from "./admin-card";
import { StatusBadge } from "./status-badge";

/**
 * Dashboard "Recently added products" list (Phase 3.6, Stitch export).
 * Thumbnails follow the public precedent exactly — `images[0] ?? imageUrl`
 * through normalizePublicImagePath (the DB `image_url` column can hold a
 * slashless relative path that next/image rejects) — then the neutral
 * no-image panel when a product has no image yet.
 */
export function RecentProductsList({ products }: { products: Product[] }) {
  return (
    <AdminCard>
      <div className="flex items-center justify-between gap-4 border-b border-hairline px-6 py-5">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Recently added products
        </h2>
        <Link
          href="/admin/products"
          className="text-xs font-medium tracking-label text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          View all
        </Link>
      </div>
      {products.length === 0 ? (
        <p className="p-6 text-sm text-taupe">No products found</p>
      ) : (
        <ul className="divide-y divide-hairline">
          {products.map((product) => {
            const imageUrl = normalizePublicImagePath(
              product.images[0] ?? product.imageUrl ?? "",
            );
            return (
              <li
                key={product.id}
                className="flex items-center justify-between gap-4 p-5 transition-colors duration-200 hover:bg-stone/50"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt=""
                      width={56}
                      height={56}
                      sizes="56px"
                      className="h-14 w-14 shrink-0 rounded border border-hairline object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="size-14 shrink-0 rounded border border-hairline bg-secondary"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium text-charcoal">
                      {product.name}
                    </p>
                    <p className="text-sm text-taupe">{product.categoryName}</p>
                  </div>
                </div>
                <StatusBadge
                  tone={product.status === "published" ? "strong" : "muted"}
                >
                  {product.status === "published" ? "Published" : "Draft"}
                </StatusBadge>
              </li>
            );
          })}
        </ul>
      )}
    </AdminCard>
  );
}
