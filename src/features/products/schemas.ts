import { z } from "zod";

/**
 * Product contracts — mirror the Phase 3.1 database constraints EXACTLY
 * (docs/DATABASE.md §1b): numeric(14,2) price (nullable = price on request),
 * old_price > price when both present, status draft/published pinned equal to
 * is_published, availability vocabulary, specification as a JSON object,
 * boundary lengths. These schemas are the contract consumed by the frontend
 * (AGENTS.md §4).
 */

export const productStatusSchema = z.enum(["draft", "published"]);

export const availabilitySchema = z.enum([
  "in_stock",
  "made_to_order",
  "out_of_stock",
]);

export const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and hyphens only.")
  .max(180);

export const specificationSchema = z.record(z.string(), z.unknown());

/** Money value from a form: "" and null both mean "no price". The DB column
 *  is numeric(14,2): 12 integer digits, max 2 decimals. */
const nullablePrice = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.coerce
    .number()
    .finite()
    .min(0, "The price cannot be negative.")
    .max(999999999999.99, "The price is too large.")
    .refine((n) => Math.round(n * 100) === n * 100, {
      message: "At most two decimal places.",
    })
    .nullable(),
);

/** A full product row as read from the database (validates the boundary). */
export const productRowSchema = z
  .object({
    id: z.uuid(),
    category_id: z.uuid(),
    name: z.string().min(1).max(200),
    slug: slugSchema,
    description: z.string().max(10000).nullable(),
    price: z.number().nonnegative().nullable(),
    old_price: z.number().nullable(),
    image_url: z.string().max(500).nullable(),
    is_featured: z.boolean(),
    is_published: z.boolean(),
    status: productStatusSchema,
    availability: availabilitySchema.nullable(),
    specification: specificationSchema.nullable(),
    sub_category_id: z.uuid().nullable(),
    deleted_at: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .refine((p) => p.old_price === null || (p.price !== null && p.old_price > p.price), {
    message: "The old price must be higher than the price.",
    path: ["old_price"],
  })
  .refine((p) => (p.status === "published") === p.is_published, {
    message: "Status and published state must agree.",
    path: ["status"],
  })
  .refine((p) => p.deleted_at === null || !p.is_published, {
    message: "A published product cannot be soft-deleted.",
    path: ["deleted_at"],
  });

/** Admin input for creating a product. */
export const productInputSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(200),
    slug: slugSchema,
    categoryId: z.uuid(),
    subCategoryId: z.uuid().nullable().optional(),
    price: nullablePrice.optional(),
    oldPrice: nullablePrice.optional(),
    description: z.string().trim().max(10000).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    specification: specificationSchema.nullable().optional(),
    availability: availabilitySchema.nullable().optional(),
    featured: z.boolean().optional(),
    status: productStatusSchema.optional(),
  })
  .refine(
    (p) => p.oldPrice == null || (p.price != null && p.oldPrice > p.price),
    { message: "The old price must be higher than the price.", path: ["oldPrice"] },
  );

/** Admin input for updating a product (all fields optional). */
export const updateProductInputSchema = z
  .object({
    productId: z.uuid(),
    name: z.string().trim().min(1, "Name is required.").max(200).optional(),
    slug: slugSchema.optional(),
    categoryId: z.uuid().optional(),
    subCategoryId: z.uuid().nullable().optional(),
    price: nullablePrice.optional(),
    oldPrice: nullablePrice.optional(),
    description: z.string().trim().max(10000).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    specification: specificationSchema.nullable().optional(),
    availability: availabilitySchema.nullable().optional(),
    featured: z.boolean().optional(),
    status: productStatusSchema.optional(),
  })
  .refine(
    (p) => p.oldPrice == null || (p.price != null && p.oldPrice > p.price),
    { message: "The old price must be higher than the price.", path: ["oldPrice"] },
  );

export type ProductInput = z.infer<typeof productInputSchema>;
export type UpdateProductInput = z.infer<typeof updateProductInputSchema>;

export const productIdSchema = z.uuid();
export const productStatusInputSchema = z.object({
  productId: z.uuid(),
  status: productStatusSchema,
});
export const toggleFeaturedInputSchema = z.object({
  productId: z.uuid(),
  featured: z.boolean(),
});

/** Validates an UPDATE payload against the row's current values so the
 *  old_price > price invariant holds after the merge. */
export function validateMergedPrice(input: {
  price?: number | null;
  oldPrice?: number | null;
  currentPrice: number | null;
  currentOldPrice: number | null;
}): { ok: true } | { ok: false; message: string } {
  const mergedPrice =
    input.price !== undefined ? input.price : input.currentPrice;
  const mergedOldPrice =
    input.oldPrice !== undefined ? input.oldPrice : input.currentOldPrice;

  if (
    mergedOldPrice !== null &&
    (mergedPrice === null || mergedOldPrice <= mergedPrice)
  ) {
    return { ok: false, message: "The old price must be higher than the price." };
  }
  return { ok: true };
}
