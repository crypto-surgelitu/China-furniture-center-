"use server";

import { z } from "zod";

import { failure, success, type ActionResult } from "@/lib/result";
import {
  categoryInputSchema,
  type CategoryInput,
} from "./schemas";

/**
 * Staff category mutations (Phase 4.2).
 *
 * `createCategory` / `updateCategory` are live. `deleteCategory` is
 * deliberately NOT implemented this phase: the categories table has no
 * soft-delete column, and the owner-approved plan adds `deleted_at` via a
 * future migration before a delete action lands (docs/TASKS.md NEEDS-BACKEND
 * note: "deleteCategory awaits owner-approved deleted_at migration"). Until
 * then the on-delete-restrict foreign keys (products.category_id,
 * categories.parent_id) remain the guard and the admin delete button stays
 * disabled.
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
