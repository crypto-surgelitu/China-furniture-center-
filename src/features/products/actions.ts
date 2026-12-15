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
import type { z } from "zod";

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

export type ProductActionResult = ActionResult<{
  productId: string;
  slug: string;
}>;

async function loadServerModules() {
  const [supabase, cache, auth] = await Promise.all([
    import("@/lib/supabase-server"),
    import("@/lib/cache"),
    import("@/server/auth"),
  ]);
  return {
    createSupabaseServerClient: supabase.createSupabaseServerClient,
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
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsedId = productIdSchema.safeParse(productId);
  if (!parsedId.success) {
    return failure("VALIDATION", "Invalid product id.");
  }

  const supabase = await createSupabaseServerClient();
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
