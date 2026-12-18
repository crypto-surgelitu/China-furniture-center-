import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CollectionsHero } from "@/components/collections/CollectionsHero";
import { CollectionsToolbar } from "@/components/collections/CollectionsToolbar";
import { ProductGrid } from "@/components/collections/ProductGrid";
import { getCategories } from "@/features/categories/queries";
import { getProducts } from "@/features/products/queries";

/**
 * Category catalogue page — the destination of the shared nav/footer links
 * (/collections/home|office|outdoor, DESIGN.md §5/§7). Renders the category's
 * published pieces with the shared grid; unknown slugs 404. The nav links
 * previously pointed at routes that did not exist (backend-auditor
 * CRITICAL, Phase 3.2 — fixed by adding this route).
 *
 * Phase 3.4 (owner wiring): the shared CollectionsToolbar sits between the
 * header block and the grid with `activeSlug` set, so the DESIGN.md §8
 * filter row appears on category routes too and marks the active tab
 * (frontend-auditor MEDIUM 2026-12-15 — the prop previously had no caller).
 * `generateMetadata` gives each category its own title/description instead
 * of duplicating /collections (AGENTS.md §7 per-page metadata).
 */

type CategoryPageProps = {
  params: Promise<{ category: string }>;
};

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const categories = await getCategories();
  const matched = categories.find((c) => c.slug === category);
  // Unknown slug: return the base catalogue metadata — the page itself
  // renders the 404 (notFound) and Next requires metadata here either way.
  if (!matched) {
    return {
      title: "Furniture Catalogue — Foshan Furniture Industry Limited",
      description:
        "Explore our curated pieces for home, office, and outdoor living.",
    };
  }
  return {
    title: `${matched.name} — Foshan Furniture Industry Limited`,
    description: `Explore our curated ${matched.name} pieces.`,
  };
}

export const instant = false;

// No generateStaticParams: the Vercel build container sees 0 DB rows, and
// Cache Components crashes when a params function returns no results —
// category slugs resolve on demand instead (Phase 13b).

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
          {/* h2, not h1 — CollectionsHero already provides the page's single
              h1 ("Furniture"); one h1 per page (AGENTS.md §7 SEO). Visuals are
              class-driven, so the tag swap changes nothing on screen. */}
          <h2 className="mb-6 font-heading text-4xl tracking-tight text-foreground">
            {matched.name}
          </h2>
          <Link
            href="/collections"
            className="inline-flex min-h-11 items-center text-xs font-medium uppercase tracking-label text-foreground transition-colors hover:text-primary"
          >
            View all furniture
          </Link>
        </div>
      </section>
      {/* Shared filter row with the active tab (DESIGN.md §8) — real data in
          backend mode; the page notFounds before this point without a
          backend, so no undefined-prop branch is needed here. */}
      <CollectionsToolbar
        categories={categories}
        count={products.length}
        activeSlug={matched.slug}
      />
      <ProductGrid products={products} />
    </main>
  );
}
