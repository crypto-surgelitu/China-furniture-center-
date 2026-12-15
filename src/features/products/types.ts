import type { Tables } from "@/types/database";
import type { availabilitySchema, productStatusSchema } from "./schemas";
import type { z } from "zod";

/**
 * Product domain types (docs/API.md §5). The frontend consumes these shapes
 * through the queries in this feature — components never call Supabase
 * directly (AGENTS.md §4).
 */

export type ProductRow = Tables<"products">;

export type ProductStatus = z.infer<typeof productStatusSchema>;
export type Availability = z.infer<typeof availabilitySchema>;

/** Public product shape returned by the catalogue queries. */
export type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string | null;
  subCategoryId: string | null;
  price: number | null;
  oldPrice: number | null;
  description: string | null;
  imageUrl: string | null;
  images: string[];
  isFeatured: boolean;
  status: ProductStatus;
  availability: Availability | null;
  specification: Record<string, unknown> | null;
  createdAt: string;
};

export type ProductListItem = Omit<Product, "description" | "specification">;
