"use server";

import { z } from "zod";

import { failure, success, type ActionResult } from "@/lib/result";
import {
  categoryDeleteSchema,
  categoryInputSchema,
  type CategoryInput,
} from "./schemas";

/**
 * Staff category mutations (Phase 4.2, delete flow Phase 9.6a).
 *
 * `createCategory` / `updateCategory` accept the optional `parent_id` the
 * database already enforces (two levels max, `prevent_category_cycle()`).
 *
 * `deleteCategory(id, moveToCategoryId?)`:
 * - refuses while direct sub-categories exist (the parent_id FK is
 *   on-delete-restrict and deleting children behind the admin's back would
 *   lose the hierarchy);
 * - counts every product still referencing the category (soft-deleted rows
 *   included — the FKs still point at them);
 * - when products exist, requires a valid target and moves them first
 *   (`category_id` + clears `sub_category_id` for a top-level category, or
 *   `sub_category_id` to a sibling for a sub-category), then deletes the row;
 * - restores the moved products if the delete step fails, so a partial
 *   failure never strands them in the target category.
 *
 * The two steps cannot share a database transaction through PostgREST without
 * an RPC/migration (the brief forbids schema changes), so the compensation is
 * the safety net.
 *
 * Server-only modules are imported dynamically inside the action bodies so
 * future admin client pages never pull next/headers or next/cache into the
 * client bundle (products/actions.ts precedent).
 */

export type CategoryActionResult = ActionResult<{ categoryId: string }>;

export type CategoryUpdateInput = Partial<CategoryInput>;

const categoryUpdateSchema = categoryInputSchema.partial();

const categoryIdSchema = z.uuid();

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
function mapWriteError(error: { code?: string } | null): {
  code: "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";
  message: string;
} {
  const code = error?.code;
  if (code === "23505") {
    return {
      code: "CONFLICT",
      message: "A category with this slug already exists.",
    };
  }
  if (code === "23503") {
    return {
      code: "NOT_FOUND",
      message: "The selected parent category does not exist.",
    };
  }
  if (code === "23514" || code === "22003" || code === "P0001") {
    return { code: "VALIDATION", message: "Please check the category details." };
  }
  return { code: "INTERNAL", message: "The category could not be saved." };
}

export async function createCategory(
  data: CategoryInput,
): Promise<CategoryActionResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = categoryInputSchema.safeParse(data);
  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Please check the category details.",
      zodFieldErrors(parsed.error),
    );
  }
  const c = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("categories")
    .insert({
      name: c.name,
      slug: c.slug,
      description: c.description ?? null,
      parent_id: c.parentId ?? null,
      sort_order: c.sortOrder ?? 0,
    })
    .select("id")
    .single();

  if (error || !created) {
    const mapped = mapWriteError(error);
    return failure(mapped.code, mapped.message);
  }

  invalidateTag("categories");

  return success({ categoryId: created.id });
}

export async function updateCategory(
  id: string,
  data: CategoryUpdateInput,
): Promise<CategoryActionResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsedId = categoryIdSchema.safeParse(id);
  const parsed = categoryUpdateSchema.safeParse(data);
  if (!parsedId.success || !parsed.success) {
    return failure("VALIDATION", "Please check the category details.");
  }
  const c = parsed.data;

  const payload = {
    ...(c.name !== undefined ? { name: c.name } : {}),
    ...(c.slug !== undefined ? { slug: c.slug } : {}),
    ...(c.description !== undefined ? { description: c.description ?? null } : {}),
    ...(c.parentId !== undefined ? { parent_id: c.parentId } : {}),
    ...(c.sortOrder !== undefined ? { sort_order: c.sortOrder } : {}),
  };
  if (Object.keys(payload).length === 0) {
    return failure("VALIDATION", "Please check the category details.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("categories")
    .update(payload)
    .eq("id", parsedId.data)
    .select("id")
    .single();

  if (error || !updated) {
    const mapped = mapWriteError(error);
    return failure(mapped.code, mapped.message);
  }

  invalidateTag("categories");

  return success({ categoryId: updated.id });
}

/**
 * Delete a category, optionally moving its products first (Phase 9.6a).
 *
 * Top-level categories own products through `category_id`; sub-categories own
 * them through `sub_category_id`. The move clears `sub_category_id` when the
 * target is top-level, because `validate_product_subcategory()` requires a
 * sub-category to belong to the product's category.
 */
export async function deleteCategory(
  id: string,
  moveToCategoryId?: string,
): Promise<CategoryActionResult> {
  const { requireStaff, createSupabaseServerClient, invalidateTag } =
    await loadServerModules();

  const staff = await requireStaff();
  if (!staff.ok) return staff;

  const parsed = categoryDeleteSchema.safeParse({ id, moveToCategoryId });
  if (!parsed.success) {
    return failure("VALIDATION", "Please check the category details.");
  }
  const targetId = parsed.data.moveToCategoryId ?? null;

  const supabase = await createSupabaseServerClient();

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, parent_id")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (categoryError) {
    return failure("INTERNAL", "The category could not be deleted.");
  }
  if (!category) {
    return failure("NOT_FOUND", "The category no longer exists.");
  }

  const { count: childCount, error: childError } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", category.id);

  if (childError) {
    return failure("INTERNAL", "The category could not be deleted.");
  }
  if ((childCount ?? 0) > 0) {
    return failure(
      "CONFLICT",
      "This category has sub-categories. Delete the sub-categories first.",
    );
  }

  const productColumn =
    category.parent_id === null ? "category_id" : "sub_category_id";

  const { count: productCount, error: productCountError } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq(productColumn, category.id);

  if (productCountError) {
    return failure("INTERNAL", "The category could not be deleted.");
  }
  const productsToMove = productCount ?? 0;

  if (productsToMove > 0 && targetId === null) {
    return failure(
      "CONFLICT",
      "This category has products. Please select a category to move them to.",
    );
  }

  let affectedProducts: Array<{
    id: string;
    category_id: string;
    sub_category_id: string | null;
  }> = [];

  if (productsToMove > 0 && targetId !== null) {
    const { data: target, error: targetError } = await supabase
      .from("categories")
      .select("id, parent_id")
      .eq("id", targetId)
      .maybeSingle();

    if (targetError) {
      return failure("INTERNAL", "The category could not be deleted.");
    }
    if (!target) {
      return failure("NOT_FOUND", "The selected category does not exist.");
    }
    if (target.id === category.id) {
      return failure(
        "VALIDATION",
        "Choose a different category to move the products to.",
      );
    }

    const targetIsValid =
      category.parent_id === null
        ? target.parent_id === null
        : target.parent_id === category.parent_id;
    if (!targetIsValid) {
      return failure(
        "VALIDATION",
        category.parent_id === null
          ? "Products can only be moved to another top-level category."
          : "Products can only be moved to another sub-category of the same parent.",
      );
    }

    const { data: rows, error: rowsError } = await supabase
      .from("products")
      .select("id, category_id, sub_category_id")
      .eq(productColumn, category.id);

    if (rowsError || !rows) {
      return failure("INTERNAL", "The category could not be deleted.");
    }
    affectedProducts = rows;

    const { error: moveError } = await supabase
      .from("products")
      .update(
        category.parent_id === null
          ? { category_id: target.id, sub_category_id: null }
          : { sub_category_id: target.id },
      )
      .eq(productColumn, category.id);

    if (moveError) {
      return failure("INTERNAL", "The category could not be deleted.");
    }
  }

  const { error: deleteError } = await supabase
    .from("categories")
    .delete()
    .eq("id", category.id);

  if (deleteError) {
    // Compensate: put the moved products back when the category row could not
    // be removed (for example a concurrent insert added a reference).
    if (affectedProducts.length > 0) {
      await Promise.all(
        affectedProducts.map((product) =>
          supabase
            .from("products")
            .update({
              category_id: product.category_id,
              sub_category_id: product.sub_category_id,
            })
            .eq("id", product.id),
        ),
      );
    }
    return failure("INTERNAL", "The category could not be deleted.");
  }

  invalidateTag("categories");
  invalidateTag("products");
  invalidateTag("admin-products");

  return success({ categoryId: category.id });
}
