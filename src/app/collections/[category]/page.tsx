import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CollectionsHero } from "@/components/collections/CollectionsHero";
import { ProductGrid } from "@/components/collections/ProductGrid";
import { getCategories } from "@/features/categories/queries";
import { getProducts } from "@/features/products/queries";

/**
 * Category catalogue page — the destination of the shared nav/footer links
 * (/collections/home|office|outdoor, DESIGN.md §5/§7). Renders the category's
 * published pieces with the shared grid; unknown slugs 404. The nav links
 * previously pointed at routes that did not exist (backend-auditor
 * CRITICAL, Phase 3.2 — fixed by adding this route).
 */

export const metadata: Metadata = {
  title: "Furniture Catalogue — Foshan Furniture Industry Limited",
  description:
    "Explore our curated pieces for home, office, and outdoor living.",
};

export const instant = false;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ category: category.slug }));
}

type CategoryPageProps = {
  params: Promise<{ category: string }>;
};

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;

  const categories = await getCategories();
  const matched = categories.find((c) => c.slug === category);
  if (!matched) notFound();

  const products = await getProducts({ categorySlug: matched.slug });

  return (
    <main>
      <CollectionsHero />
      <section className="bg-background">
        <div className="mx-auto max-w-content px-6 pt-10 md:pt-14">
          <p className="mb-2 text-xs font-medium uppercase tracking-label text-muted-foreground">
            Collection
          </p>
          <h1 className="mb-6 font-heading text-4xl tracking-tight text-foreground">
            {matched.name}
          </h1>
          <Link
            href="/collections"
            className="inline-flex min-h-11 items-center text-xs font-medium uppercase tracking-label text-foreground transition-colors hover:text-primary"
          >
            View all furniture
          </Link>
        </div>
      </section>
      <ProductGrid products={products} />
    </main>
  );
}
