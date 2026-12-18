import { z } from "zod";

/**
 * Category contracts — mirror the Phase 3.1 database exactly: name 1–80,
 * kebab-case slug, sort_order >= 0, optional parent_id (two levels max,
 * enforced in the DB), description <= 500.
 */

export const categoryRowSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(80),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100),
  description: z.string().max(500).nullable(),
  image_url: z.string().max(500).nullable(),
  parent_id: z.uuid().nullable(),
  sort_order: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100),
  parentId: z.uuid().nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

/**
 * Delete contract (Phase 9.6a). `moveToCategoryId` is required by the action
 * only when the category still holds products; the action decides based on a
 * live count, never on the client's word.
 */
export const categoryDeleteSchema = z.object({
  id: z.uuid(),
  moveToCategoryId: z.uuid().optional(),
});

export type CategoryDeleteInput = z.infer<typeof categoryDeleteSchema>;
