"use server";

import { failure, success, type ActionResult } from "@/lib/result";
import type { Json } from "@/types/database";
import {
  productIdSchema,
  productInputSchema,
  productStatusInputSchema,
  toggleFeaturedInputSchema,
  updateProductInputSchema,
  validateMergedPrice,
  type ProductInput,
  type UpdateProductInput,
} from "./schemas";
import { z } from "zod";

/**
 * Product mutations (docs/API.md §5). Every action re-checks the staff
 * session itself — middleware is never the only gate. Writes go through the
 * session client, so RLS staff policies and the audit triggers (attribution)
 * stay in force. Products are soft-deleted; there is no hard delete.
 *
 * Server-only modules are imported dynamically inside the action bodies so
 * future admin client pages never pull next/headers or next/cache into the
 * client bundle.
 */

const PUBLISHED = "published";

// ---------------------------------------------------------------------------
// Product image storage (Phase 9.1, docs/API.md §5)
// ---------------------------------------------------------------------------
// The `product-images` bucket is PUBLIC (owner-approved 2026-12-18,
// docs/DATABASE.md §4) so anonymous <img> reads work; storage RLS locks
// insert/update/delete to is_staff(). Storage operations run through the
// service-role client (server-only) while product_images rows go through the
// session client so table RLS stays in force.

const PRODUCT_IMAGES_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (Phase 9.1 owner decision)
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type UploadProductImageResult =
  | { success: true; publicUrl: string }
  | { success: false; error: string };

export type DeleteProductImagesResult =
  | { success: true }
  | { success: false; error: string };

/** Magic-byte check (AGENTS.md §8): the declared type must match the bytes. */
function matchesImageSignature(type: string, bytes: Uint8Array): boolean {
  switch (type) {
    case "image/jpeg":
    case "image/jpg":
      return (
        bytes.length >= 3 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff
      );
    case "image/png":
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case "image/gif":
      return (
        bytes.length >= 6 &&
        bytes[0] === 0x47 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x38 &&
        (bytes[4] === 0x37 || bytes[4] === 0x39) &&
        bytes[5] === 0x61
      );
    case "image/webp":
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    default:
      return false;
  }
}

/** Bucket object path: <product_id>/<timestamp>-<sanitized file name>. */
function safeObjectPath(
  productId: string,
  fileName: string,
  now: number,
): string {
  const cleaned = fileName.trim().replace(/\s+/g, "_").replace(/[^\w.\-]/g, "");
  const base = cleaned.length > 0 ? cleaned : "image";
  return `${productId}/${now}-${base}`;
}

/**
 * Strips a stored image URL down to the bucket object path for
 * storage.remove(): `.../storage/v1/object/public/product-images/<path>`
 * (or the authenticated variant) → `<path>`; a bare `<uuid>/<file>` path is
 * returned as-is. Non-bucket values (e.g. the seed's static `images/*.webp`
 * paths) return null and are skipped by bucket cleanup.
 */
function storagePathFromUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const marker = `/${PRODUCT_IMAGES_BUCKET}/`;
  const idx = trimmed.indexOf(marker);
  if (idx !== -1) {
    const path = (trimmed.slice(idx + marker.length).split("?")[0] ?? "").trim();
    return path.length > 0 ? path : null;
  }
  if (/^[0-9a-fA-F-]{36}\/[^\s/]+$/.test(trimmed)) return trimmed;
  return null;
}

export type ProductActionResult = ActionResult<{
  productId: string;
  slug: string;
}>;

async function loadServerModules() {
  const [supabase, envServer, cache, auth] = await Promise.all([
    import("@/lib/supabase-server"),
    import("@/lib/env.server"),
    import("@/lib/cache"),
    import("@/server/auth"),
  ]);
  return {
    createSupabaseServerClient: supabase.createSupabaseServerClient,
    createSupabaseAdminClient: supabase.createSupabaseAdminClient,
    hasServiceRoleKey: envServer.hasServiceRoleKey,
    invalidateTag: cache.invalidateTag,
    requireStaff: auth.requireStaff,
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

/** Maps Postgres errors to the public error contract. */
function mapWriteError(
  error: { code?: string; message?: string } | null,
): { code: "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "INTERNAL"; message: string } {
  const code = error?.code;
  if (code === "23505") return { code: "CONFLICT", message: "A product with this slug already exists." };
  if (code === "23503") return { code: "NOT_FOUND", message: "The selected category does not exist." };
  if (code === "23514" || code === "22003" || code === "P0001") {
    return { code: "VALIDATION", message: "Please check the product details." };
  }
  return { code: "INTERNAL", message: "The product could not be saved." };
}

export async function createProduct(
  input: ProductInput,
): Promise<ProductActionResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Please check the product details.",
      zodFieldErrors(parsed.error),
    );
  }
  const p = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .insert({
      name: p.name,
      slug: p.slug,
      category_id: p.categoryId,
      sub_category_id: p.subCategoryId ?? null,
      price: p.price ?? null,
      old_price: p.oldPrice ?? null,
      description: p.description ?? null,
      image_url: p.imageUrl ?? null,
      specification: (p.specification ?? null) as Json | null,
      availability: p.availability ?? null,
      is_featured: p.featured ?? false,
      status: p.status ?? "draft",
      is_published: (p.status ?? "draft") === PUBLISHED,
    })
    .select("id, slug")
    .single();

  if (error || !data) {
    const mapped = mapWriteError(error);
    return failure(mapped.code, mapped.message);
  }

  invalidateTag("products");
  invalidateTag("categories");
  invalidateTag("admin-products");

  return success({ productId: data.id, slug: data.slug });
}

export async function updateProduct(
  input: UpdateProductInput,
): Promise<ProductActionResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = updateProductInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Please check the product details.",
      zodFieldErrors(parsed.error),
    );
  }
  const p = parsed.data;

  const supabase = await createSupabaseServerClient();

  const { data: current } = await supabase
    .from("products")
    .select("id, slug, deleted_at, price, old_price")
    .eq("id", p.productId)
    .maybeSingle();

  if (!current) return failure("NOT_FOUND", "Product not found.");
  if (current.deleted_at) {
    return failure("CONFLICT", "A soft-deleted product cannot be edited.");
  }

  // Validate the merged price pair: an oldPrice-only update is valid and
  // must be checked against the current price.
  const merged = validateMergedPrice({
    price: p.price,
    oldPrice: p.oldPrice,
    currentPrice: current.price,
    currentOldPrice: current.old_price,
  });
  if (!merged.ok) {
    return failure("VALIDATION", merged.message, { oldPrice: [merged.message] });
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      ...(p.name !== undefined ? { name: p.name } : {}),
      ...(p.slug !== undefined ? { slug: p.slug } : {}),
      ...(p.categoryId !== undefined ? { category_id: p.categoryId } : {}),
      ...(p.subCategoryId !== undefined
        ? { sub_category_id: p.subCategoryId }
        : {}),
      ...(p.price !== undefined ? { price: p.price } : {}),
      ...(p.oldPrice !== undefined ? { old_price: p.oldPrice } : {}),
      ...(p.description !== undefined ? { description: p.description } : {}),
      ...(p.imageUrl !== undefined ? { image_url: p.imageUrl } : {}),
      ...(p.specification !== undefined
        ? { specification: (p.specification ?? null) as Json | null }
        : {}),
      ...(p.availability !== undefined
        ? { availability: p.availability }
        : {}),
      ...(p.featured !== undefined ? { is_featured: p.featured } : {}),
      ...(p.status !== undefined
        ? { status: p.status, is_published: p.status === PUBLISHED }
        : {}),
    })
    .eq("id", p.productId)
    .select("id, slug")
    .single();

  if (error || !data) {
    const mapped = mapWriteError(error);
    return failure(mapped.code, mapped.message);
  }

  invalidateTag("products");
  invalidateTag("categories");
  invalidateTag("admin-products");

  return success({ productId: data.id, slug: data.slug });
}

export async function deleteProduct(
  productId: string,
): Promise<ActionResult<null>> {
  const {
    requireStaff,
    createSupabaseServerClient,
    createSupabaseAdminClient,
    hasServiceRoleKey,
    invalidateTag,
  } = await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsedId = productIdSchema.safeParse(productId);
  if (!parsedId.success) {
    return failure("VALIDATION", "Invalid product id.");
  }

  const supabase = await createSupabaseServerClient();

  // Storage objects can't join the DB transaction, so the bucket is cleaned
  // first (Phase 9.1): every object for this product must be gone before the
  // product is soft-deleted. Non-bucket URLs (the seed's static
  // `images/*.webp` paths) are skipped here — their rows are removed below
  // and they have no bucket object to delete.
  const { data: imageRows } = await supabase
    .from("product_images")
    .select("url")
    .eq("product_id", parsedId.data);

  const paths = Array.from(
    new Set(
      (imageRows ?? [])
        .map((row) => storagePathFromUrl(row.url))
        .filter((path): path is string => path !== null),
    ),
  );

  if (paths.length > 0) {
    if (!hasServiceRoleKey) {
      return failure("INTERNAL", "The product could not be deleted.");
    }
    const admin = createSupabaseAdminClient();
    const { error: storageError } = await admin.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove(paths);
    if (storageError) {
      return failure("INTERNAL", "The product could not be deleted.");
    }
  }

  const { error: imageRowsError } = await supabase
    .from("product_images")
    .delete()
    .eq("product_id", parsedId.data);
  if (imageRowsError) {
    return failure("INTERNAL", "The product could not be deleted.");
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      is_published: false,
      status: "draft",
      deleted_at: new Date().toISOString(),
    })
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();

  if (error) return failure("INTERNAL", "The product could not be deleted.");
  if (!data) return failure("NOT_FOUND", "Product not found.");

  invalidateTag("products");
  invalidateTag("categories");
  invalidateTag("admin-products");

  return success(null);
}

/**
 * Uploads one image file to the `product-images` bucket and attaches a
 * `product_images` row so the public gallery picks it up.
 *
 * Staff-only. The file must be one of the allowed image types (checked
 * against BOTH the declared MIME type and the file's magic bytes, AGENTS.md
 * §8) and at most 5 MB. The object path is
 * `<productId>/<timestamp>-<sanitized-name>`; the returned publicUrl comes
 * from getPublicUrl (the bucket is public — docs/DATABASE.md §4).
 */
export async function uploadProductImage(
  productId: string,
  file: File,
): Promise<UploadProductImageResult> {
  const {
    requireStaff,
    createSupabaseServerClient,
    createSupabaseAdminClient,
    hasServiceRoleKey,
    invalidateTag,
  } = await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return { success: false, error: "Sign in to continue." };

  const parsedId = productIdSchema.safeParse(productId);
  if (!parsedId.success) {
    return { success: false, error: "Invalid product id." };
  }

  if (!(file instanceof File)) {
    return { success: false, error: "Please choose an image file." };
  }
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return {
      success: false,
      error: "Unsupported image type. Please use JPEG, PNG, WebP or GIF.",
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      success: false,
      error: "The image is too large. Maximum size is 5 MB.",
    };
  }

  const buffer = await file.arrayBuffer();
  if (!matchesImageSignature(file.type, new Uint8Array(buffer.slice(0, 12)))) {
    return {
      success: false,
      error: "The file contents do not match the declared image type.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: product } = await supabase
    .from("products")
    .select("id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (!product) return { success: false, error: "Product not found." };

  if (!hasServiceRoleKey) {
    return { success: false, error: "Image storage is not configured." };
  }
  const admin = createSupabaseAdminClient();

  const path = safeObjectPath(parsedId.data, file.name, Date.now());
  const { error: uploadError } = await admin.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, buffer, { contentType: file.type, upsert: false });
  if (uploadError) {
    return { success: false, error: uploadError.message };
  }

  const { data: urlData } = admin.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(path);
  const publicUrl = urlData?.publicUrl;
  if (!publicUrl) {
    await admin.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
    return { success: false, error: "The uploaded image URL could not be built." };
  }

  // Attach the gallery row so catalogue queries return this image. The next
  // sort_order continues the product's existing gallery.
  const { data: lastRow } = await supabase
    .from("product_images")
    .select("sort_order")
    .eq("product_id", parsedId.data)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextSortOrder = (lastRow?.sort_order ?? -1) + 1;

  const { error: insertError } = await supabase
    .from("product_images")
    .insert({
      product_id: parsedId.data,
      url: publicUrl,
      sort_order: nextSortOrder,
    });
  if (insertError) {
    await admin.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
    return { success: false, error: "The image could not be attached to the product." };
  }

  invalidateTag("products");
  invalidateTag("admin-products");

  return { success: true, publicUrl };
}

/**
 * Removes images from the `product-images` bucket and deletes their
 * `product_images` rows. Accepts stored URLs (public or authenticated) or
 * bare bucket paths; non-bucket values (e.g. the seed's static paths) skip
 * bucket removal but still lose their rows. Staff-only.
 */
export async function deleteProductImages(
  urls: string[],
): Promise<DeleteProductImagesResult> {
  const {
    requireStaff,
    createSupabaseServerClient,
    createSupabaseAdminClient,
    hasServiceRoleKey,
    invalidateTag,
  } = await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return { success: false, error: "Sign in to continue." };

  const parsed = z
    .array(z.string().trim().min(1).max(500))
    .safeParse(urls);
  if (!parsed.success) {
    return { success: false, error: "Invalid image list." };
  }

  const paths = Array.from(
    new Set(
      parsed.data
        .map((url) => storagePathFromUrl(url))
        .filter((path): path is string => path !== null),
    ),
  );

  if (paths.length > 0) {
    if (!hasServiceRoleKey) {
      return { success: false, error: "Image storage is not configured." };
    }
    const admin = createSupabaseAdminClient();
    const { error: removeError } = await admin.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove(paths);
    if (removeError) {
      return { success: false, error: removeError.message };
    }
  }

  const supabase = await createSupabaseServerClient();
  const { error: rowError } = await supabase
    .from("product_images")
    .delete()
    .in("url", parsed.data);
  if (rowError) {
    return { success: false, error: "The image rows could not be removed." };
  }

  invalidateTag("products");
  invalidateTag("admin-products");

  return { success: true };
}

export type ReorderProductImagesResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Rewrites `sort_order` for a product's gallery rows to match the given URL
 * order (Phase 9.3): position i in `urls` becomes `sort_order = i`, so the
 * first URL is the cover the public gallery shows first. Staff-only. The
 * updates run one row at a time (no RPC exists and the schema is unchanged
 * for this phase); rows whose URL no longer matches simply skip.
 */
export async function reorderProductImages(
  productId: string,
  urls: string[],
): Promise<ReorderProductImagesResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return { success: false, error: "Sign in to continue." };

  const parsedId = productIdSchema.safeParse(productId);
  if (!parsedId.success) {
    return { success: false, error: "Invalid product id." };
  }

  const parsed = z
    .array(z.string().trim().min(1).max(500))
    .min(1)
    .safeParse(urls);
  if (!parsed.success) {
    return { success: false, error: "Invalid image list." };
  }

  const supabase = await createSupabaseServerClient();
  for (const [index, url] of parsed.data.entries()) {
    // The generated Update type requires `url` — re-writing the same value is
    // a no-op on the row we match by url (src/types/database.ts is generated).
    const { error } = await supabase
      .from("product_images")
      .update({ sort_order: index, url })
      .eq("product_id", parsedId.data)
      .eq("url", url);
    if (error) {
      return { success: false, error: "The image order could not be saved." };
    }
  }

  invalidateTag("products");
  invalidateTag("admin-products");

  return { success: true };
}

export async function setProductStatus(
  productId: string,
  status: z.infer<typeof productStatusInputSchema>["status"],
): Promise<ActionResult<{ status: string }>> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = productStatusInputSchema.safeParse({ productId, status });
  if (!parsed.success) {
    return failure("VALIDATION", "Invalid product status input.");
  }

  const supabase = await createSupabaseServerClient();

  const { data: current } = await supabase
    .from("products")
    .select("id, deleted_at")
    .eq("id", parsed.data.productId)
    .maybeSingle();
  if (!current) return failure("NOT_FOUND", "Product not found.");
  if (current.deleted_at) {
    return failure("CONFLICT", "A soft-deleted product cannot be published.");
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      status: parsed.data.status,
      is_published: parsed.data.status === PUBLISHED,
    })
    .eq("id", parsed.data.productId)
    .select("id")
    .maybeSingle();

  if (error) return failure("INTERNAL", "The status could not be changed.");
  if (!data) return failure("NOT_FOUND", "Product not found.");

  invalidateTag("products");
  invalidateTag("admin-products");

  return success({ status: parsed.data.status });
}

export async function toggleFeatured(
  productId: string,
  featured: boolean,
): Promise<ActionResult<{ featured: boolean }>> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = toggleFeaturedInputSchema.safeParse({ productId, featured });
  if (!parsed.success) {
    return failure("VALIDATION", "Invalid input.");
  }

  const supabase = await createSupabaseServerClient();

  const { data: current } = await supabase
    .from("products")
    .select("id, deleted_at")
    .eq("id", parsed.data.productId)
    .maybeSingle();
  if (!current) return failure("NOT_FOUND", "Product not found.");
  if (current.deleted_at) {
    return failure("CONFLICT", "A soft-deleted product cannot be featured.");
  }

  const { data, error } = await supabase
    .from("products")
    .update({ is_featured: parsed.data.featured })
    .eq("id", parsed.data.productId)
    .select("id")
    .maybeSingle();

  if (error) return failure("INTERNAL", "The featured flag could not be changed.");
  if (!data) return failure("NOT_FOUND", "Product not found.");

  invalidateTag("products");
  invalidateTag("admin-products");

  return success({ featured: parsed.data.featured });
}
