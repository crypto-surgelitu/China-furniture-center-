import { unstable_cache } from "next/cache";
import { z } from "zod";

import { hasSupabase } from "@/lib/env";
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
} from "@/lib/supabase-server";
import { requireStaff } from "@/server/auth";
import { slugSchema } from "@/features/products/schemas";
import type {
  Availability,
  Product,
  ProductStatus,
} from "@/features/products/types";

/**
 * Server-only catalogue reads. The anonymous client + RLS return only
 * published, non-deleted rows. Public reads are cached with the `products`
 * tag (Next unstable_cache) so pages prerender under cacheComponents and the
 * product actions invalidate them; product images ride the same cache scope.
 * When the Supabase environment is not configured (fresh checkout, no
 * .env.local), every query returns an empty result and the UI falls back to
 * its static placeholders (docs/TASKS.md §7).
 */

type ProductRowWithCategory = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | null;
  old_price: number | null;
  image_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  status: ProductStatus;
  availability: Availability | null;
  specification: Record<string, unknown> | null;
  sub_category_id: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  categories: { name: string } | null;
};

const rowShapeSchema = z.object({
  id: z.uuid(),
  category_id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  price: z.number().nullable(),
  old_price: z.number().nullable(),
  image_url: z.string().nullable(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
  status: z.enum(["draft", "published"]),
  availability: z.string().nullable(),
  specification: z.record(z.string(), z.unknown()).nullable(),
  sub_category_id: z.uuid().nullable(),
  deleted_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  categories: z.object({ name: z.string() }).nullable(),
});

const imageRowShapeSchema = z.object({
  product_id: z.uuid(),
  url: z.string(),
  sort_order: z.number(),
});

function toProduct(row: ProductRowWithCategory, images: string[]): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    categoryId: row.category_id,
    categoryName: row.categories?.name ?? null,
    subCategoryId: row.sub_category_id,
    price: row.price,
    oldPrice: row.old_price,
    description: row.description,
    imageUrl: row.image_url,
    images,
    isFeatured: row.is_featured,
    status: row.status,
    availability: row.availability,
    specification: row.specification,
    createdAt: row.created_at,
  };
}

export type ProductQueryOptions = {
  categorySlug?: string;
  featured?: boolean;
  limit?: number;
};

const queryOptionsSchema = z.object({
  categorySlug: slugSchema.optional(),
  featured: z.boolean().optional(),
  limit: z.number().int().min(1).max(50).optional(),
});

async function fetchProducts(
  rawOptions: ProductQueryOptions,
): Promise<Product[]> {
  const options = queryOptionsSchema.safeParse(rawOptions);
  if (!options.success) return [];

  const supabase = createSupabasePublicClient();

  let query = supabase
    .from("products")
    .select("*, categories!products_category_id_fkey(name)")
    .order("created_at", { ascending: false });

  if (options.data.featured) query = query.eq("is_featured", true);

  if (options.data.categorySlug) {
    const { data: category } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", options.data.categorySlug)
      .maybeSingle();
    if (!category) return [];
    query = query.eq("category_id", category.id);
  }

  // Cap every list read (a catalogue page never loads more than 50 rows).
  query = query.limit(options.data.limit ?? 50);

  const { data, error } = await query;
  if (error || !data) return [];

  const rows: ProductRowWithCategory[] = [];
  for (const item of data) {
    const parsed = rowShapeSchema.safeParse(item);
    if (parsed.success) rows.push(parsed.data as ProductRowWithCategory);
  }

  if (rows.length === 0) return [];

  const { data: imageRows } = await supabase
    .from("product_images")
    .select("product_id, url, sort_order")
    .in(
      "product_id",
      rows.map((r) => r.id),
    )
    .order("sort_order", { ascending: true });

  const imagesByProduct = new Map<string, string[]>();
  for (const item of imageRows ?? []) {
    const parsed = imageRowShapeSchema.safeParse(item);
    if (!parsed.success) continue;
    const list = imagesByProduct.get(parsed.data.product_id) ?? [];
    list.push(parsed.data.url);
    imagesByProduct.set(parsed.data.product_id, list);
  }

  return rows.map((row) => toProduct(row, imagesByProduct.get(row.id) ?? []));
}

const cachedProducts = unstable_cache(fetchProducts, ["catalogue-products"], {
  tags: ["products", "categories"],
});

export async function getProducts(
  options: ProductQueryOptions = {},
): Promise<Product[]> {
  if (!hasSupabase) return [];
  if (options.categorySlug) {
    const parsed = slugSchema.safeParse(options.categorySlug);
    if (!parsed.success) return [];
  }
  return cachedProducts(options);
}

const searchQuerySchema = z.string().trim().min(1).max(100);

/**
 * Build the PostgREST `ilike` operand for a visitor term. `.or()` takes a raw
 * PostgREST filter string (postgrest-js docs), so the term is escaped in two
 * layers before interpolation:
 * - LIKE wildcards (`\`, `%`, `_`, and PostgREST's `*` alias) match literally;
 * - the value is double-quoted so `,()` cannot add filter conditions, with
 *   `\` and `"` escaped for PostgREST's quoted-value parser (which consumes
 *   one backslash level before PostgreSQL sees the pattern).
 */
function toIlikeOperand(term: string): string {
  const escapedLike = term.replace(/[\\%_*]/g, (c) => `\\${c}`);
  const escapedFilter = escapedLike
    .split("\\")
    .join("\\\\")
    .split('"')
    .join('\\"');
  return `"%${escapedFilter}%"`;
}

/**
 * Public product search (Phase 9.5a): case-insensitive substring match on
 * name OR description across published, non-deleted products only. Uses the
 * anonymous public client (no cookies, no service role; RLS enforces the same
 * guards), ordered by name and capped at 50 rows like the other lists. Blank
 * or oversized input returns [] without querying. Not cached — the term is
 * per-request input.
 */
export async function searchProducts(query: string): Promise<Product[]> {
  if (!hasSupabase) return [];

  const parsedQuery = searchQuerySchema.safeParse(query);
  if (!parsedQuery.success) return [];

  const operand = toIlikeOperand(parsedQuery.data);
  const supabase = createSupabasePublicClient();

  const { data, error } = await supabase
    .from("products")
    .select("*, categories!products_category_id_fkey(name)")
    .eq("status", "published")
    .is("deleted_at", null)
    .or(`name.ilike.${operand},description.ilike.${operand}`)
    .order("name", { ascending: true })
    .limit(50);

  if (error || !data) return [];

  const rows: ProductRowWithCategory[] = [];
  for (const item of data) {
    const parsed = rowShapeSchema.safeParse(item);
    if (parsed.success) rows.push(parsed.data as ProductRowWithCategory);
  }
  if (rows.length === 0) return [];

  const { data: imageRows } = await supabase
    .from("product_images")
    .select("product_id, url, sort_order")
    .in(
      "product_id",
      rows.map((r) => r.id),
    )
    .order("sort_order", { ascending: true });

  const imagesByProduct = new Map<string, string[]>();
  for (const item of imageRows ?? []) {
    const parsed = imageRowShapeSchema.safeParse(item);
    if (!parsed.success) continue;
    const list = imagesByProduct.get(parsed.data.product_id) ?? [];
    list.push(parsed.data.url);
    imagesByProduct.set(parsed.data.product_id, list);
  }

  return rows.map((row) => toProduct(row, imagesByProduct.get(row.id) ?? []));
}

const cachedProductBySlug = unstable_cache(
  async (slug: string): Promise<Product | null> => {
    const supabase = createSupabasePublicClient();

    const { data, error } = await supabase
      .from("products")
      .select("*, categories!products_category_id_fkey(name)")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !data) return null;

    const parsed = rowShapeSchema.safeParse(data);
    if (!parsed.success) return null;
    const row = parsed.data as ProductRowWithCategory;

    const { data: imageRows } = await supabase
      .from("product_images")
      .select("product_id, url, sort_order")
      .eq("product_id", row.id)
      .order("sort_order", { ascending: true });

    const images: string[] = [];
    for (const item of imageRows ?? []) {
      const img = imageRowShapeSchema.safeParse(item);
      if (img.success) images.push(img.data.url);
    }

    return toProduct(row, images);
  },
  ["catalogue-product"],
  { tags: ["products", "categories"] },
);

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!hasSupabase) return null;

  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) return null;

  return cachedProductBySlug(parsedSlug.data);
}

export async function getFeaturedProducts(limit = 6): Promise<Product[]> {
  return getProducts({ featured: true, limit });
}

const cachedRelatedProducts = unstable_cache(
  async (categoryId: string, excludeId: string, limit: number): Promise<Product[]> => {
    const supabase = createSupabasePublicClient();

    const { data, error } = await supabase
      .from("products")
      .select("*, categories!products_category_id_fkey(name)")
      .eq("category_id", categoryId)
      .neq("id", excludeId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    const rows: ProductRowWithCategory[] = [];
    for (const item of data) {
      const parsed = rowShapeSchema.safeParse(item);
      if (parsed.success) rows.push(parsed.data as ProductRowWithCategory);
    }
    if (rows.length === 0) return [];

    const { data: imageRows } = await supabase
      .from("product_images")
      .select("product_id, url, sort_order")
      .in(
        "product_id",
        rows.map((r) => r.id),
      )
      .order("sort_order", { ascending: true });

    const imagesByProduct = new Map<string, string[]>();
    for (const item of imageRows ?? []) {
      const parsed = imageRowShapeSchema.safeParse(item);
      if (!parsed.success) continue;
      const list = imagesByProduct.get(parsed.data.product_id) ?? [];
      list.push(parsed.data.url);
      imagesByProduct.set(parsed.data.product_id, list);
    }

    return rows.map((row) => toProduct(row, imagesByProduct.get(row.id) ?? []));
  },
  ["catalogue-related"],
  { tags: ["products", "categories"] },
);

export async function listRelatedProducts(
  categoryId: string,
  excludeId: string,
  limit = 4,
): Promise<Product[]> {
  if (!hasSupabase) return [];

  const parsed = z
    .object({
      categoryId: z.uuid(),
      excludeId: z.uuid(),
      limit: z.number().int().min(1).max(12),
    })
    .safeParse({ categoryId, excludeId, limit });
  if (!parsed.success) return [];

  return cachedRelatedProducts(
    parsed.data.categoryId,
    parsed.data.excludeId,
    parsed.data.limit,
  );
}

const cachedProductNames = unstable_cache(
  async (): Promise<{ id: string; name: string }[]> => {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, name")
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    const names: { id: string; name: string }[] = [];
    for (const item of data) {
      const parsed = z
        .object({ id: z.uuid(), name: z.string() })
        .safeParse(item);
      if (parsed.success) names.push(parsed.data);
    }
    return names;
  },
  ["catalogue-product-names"],
  { tags: ["products"] },
);

/** Minimal id+name list for the Contact form's product dropdown. */
export async function getProductNames(): Promise<{ id: string; name: string }[]> {
  if (!hasSupabase) return [];
  return cachedProductNames();
}

const cachedPublishedSlugs = unstable_cache(
  async (): Promise<string[]> => {
    const supabase = createSupabasePublicClient();
    const { data } = await supabase.from("products").select("slug");
    const slugs = (data ?? [])
      .map((r) => r.slug)
      .filter((s): s is string => typeof s === "string");
    return slugs;
  },
  ["catalogue-slugs"],
  { tags: ["products"] },
);

/** Build-time helper: the list of published slugs for generateStaticParams. */
export async function listPublishedSlugs(): Promise<string[]> {
  if (!hasSupabase) return [];
  return cachedPublishedSlugs();
}

/**
 * Staff-only admin reads (Phase 4.2).
 *
 * The anonymous client's RLS hides drafts; the session client under a staff
 * session sees every live row (`products_staff_select` uses is_staff()), so
 * these queries deliberately apply NO is_published filter — drafts included.
 * Soft-deleted rows (deleteProduct sets deleted_at) stay out of the admin
 * list: there is no trash view. Not cached — staff data must be fresh.
 */
export async function getAdminProducts(): Promise<Product[]> {
  if (!hasSupabase) return [];

  const staff = await requireStaff();
  if (!staff.ok) return [];

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories!products_category_id_fkey(name)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  const rows: ProductRowWithCategory[] = [];
  for (const item of data) {
    const parsed = rowShapeSchema.safeParse(item);
    if (parsed.success) rows.push(parsed.data as ProductRowWithCategory);
  }
  if (rows.length === 0) return [];

  const { data: imageRows } = await supabase
    .from("product_images")
    .select("product_id, url, sort_order")
    .in(
      "product_id",
      rows.map((r) => r.id),
    )
    .order("sort_order", { ascending: true });

  const imagesByProduct = new Map<string, string[]>();
  for (const item of imageRows ?? []) {
    const parsed = imageRowShapeSchema.safeParse(item);
    if (!parsed.success) continue;
    const list = imagesByProduct.get(parsed.data.product_id) ?? [];
    list.push(parsed.data.url);
    imagesByProduct.set(parsed.data.product_id, list);
  }

  return rows.map((row) => toProduct(row, imagesByProduct.get(row.id) ?? []));
}

/**
 * Staff-only single product (drafts included) for the admin edit form.
 * Same rules as getAdminProducts: no is_published filter, soft-deleted rows
 * excluded, staff session required.
 */
export async function getAdminProduct(
  productId: string,
): Promise<Product | null> {
  if (!hasSupabase) return null;

  const parsedId = z.uuid().safeParse(productId);
  if (!parsedId.success) return null;

  const staff = await requireStaff();
  if (!staff.ok) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories!products_category_id_fkey(name)")
    .eq("id", parsedId.data)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;

  const parsed = rowShapeSchema.safeParse(data);
  if (!parsed.success) return null;
  const row = parsed.data as ProductRowWithCategory;

  const { data: imageRows } = await supabase
    .from("product_images")
    .select("product_id, url, sort_order")
    .eq("product_id", row.id)
    .order("sort_order", { ascending: true });

  const images: string[] = [];
  for (const item of imageRows ?? []) {
    const img = imageRowShapeSchema.safeParse(item);
    if (img.success) images.push(img.data.url);
  }

  return toProduct(row, images);
}
