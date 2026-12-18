export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
};

export type CategoryTree = Category & { children: Category[] };

/**
 * Admin usage counts for the delete flow (Phase 9.6a). `productCount` counts
 * every product still referencing the category, including soft-deleted rows,
 * because the on-delete-restrict foreign keys still point at it.
 */
export type CategoryUsage = {
  productCount: number;
  childCount: number;
};
