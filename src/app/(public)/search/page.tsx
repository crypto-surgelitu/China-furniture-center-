import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { ProductGrid } from "@/components/collections/ProductGrid";
import { FadeRise } from "@/components/home/fade-rise";
import { SITE_BASE_URL } from "@/config/site";
import { searchProducts } from "@/features/products/queries";
import { cn } from "@/lib/utils";

/**
 * Public search screen (Phase 9.5b) — DESIGN.md §8 "search": a top search
 * band over the same product grid Collections uses, so the results keep the
 * catalogue's visual language (ProductCard, 4:5 images, "Read more").
 *
 * The Navbar search icon links here without a query; the GET form posts
 * `?q=` back to this route (no client JS, no local catalogue copy — results
 * always come from the public `searchProducts()` contract: published,
 * non-deleted, name OR description, case-insensitive, capped at 50).
 *
 * `export const instant = false` (Next 16 route segment config, cacheComponents):
 * the term lives in `searchParams`, so this route renders per request and is
 * allowed to block the navigation instead of shipping an empty static shell —
 * the same mode as /collections/[category] and the admin screens.
 */

type SearchPageProps = {
  // Next repeats a query param as an array (?q=a&q=b), so the runtime shape
  // is string | string[] even though the normal case is a plain string.
  searchParams: Promise<{ q?: string | string[] }>;
};

/**
 * `q` is request input (AGENTS.md §7): normalised with Zod at the boundary
 * before it reaches the query or the DOM. `searchProducts()` re-validates the
 * term itself (trim, 1–100 chars, LIKE-escaped), so an oversized or blank
 * term simply yields no results.
 */
const searchParamsSchema = z.object({
  q: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""))),
});

// searchProducts rejects terms longer than 100 chars, so capping here keeps
// the h1, the input value and the returned rows describing the same term.
const TERM_MAX_LENGTH = 100;

export const metadata: Metadata = {
  // The root layout template renders this as "Search | Foshan Furniture".
  title: "Search",
  description: "Search the Foshan Furniture catalogue by name or description.",
  alternates: { canonical: `${SITE_BASE_URL}/search` },
};

export const instant = false;

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const parsed = searchParamsSchema.safeParse(params);
  const q = (parsed.success ? parsed.data.q : "")
    .trim()
    .slice(0, TERM_MAX_LENGTH);
  const hasQuery = q.length > 0;
  const results = hasQuery ? await searchProducts(q) : [];

  return (
    <main>
      {/* Search band — same max-w-content column and type scale as the
          Collections hero, so the screen reads as part of the catalogue. */}
      <section className="border-b border-border bg-background">
        <div
          className={cn(
            "mx-auto max-w-content px-6 pt-16 pb-10 md:pt-24 md:pb-12",
            // No term yet: the whole band centres around the query field.
            hasQuery ? "" : "text-center",
          )}
        >
          <p className="mb-3 text-xs font-medium uppercase tracking-label text-muted-foreground">
            Search
          </p>
          <h1 className="mb-6 break-words font-heading text-5xl tracking-tight text-foreground md:text-6xl">
            {hasQuery ? `Search results for '${q}'` : "Search our catalogue"}
          </h1>
          {/* Plain GET form: Enter (or the mobile keyboard's search key)
              submits ?q= back to this route — no client bundle needed. */}
          <form
            method="get"
            action="/search"
            className={cn(
              "w-full",
              hasQuery ? "max-w-2xl" : "mx-auto max-w-xl",
            )}
          >
            <label htmlFor="search-query" className="sr-only">
              Search the catalogue
            </label>
            <input
              id="search-query"
              name="q"
              type="search"
              defaultValue={q}
              // Landing here from the Navbar icon focuses the field (Phase 9.5b).
              autoFocus
              autoComplete="off"
              placeholder="Search by name or description"
              className="h-12 w-full rounded border border-hairline bg-ivory px-4 text-base text-charcoal transition-colors duration-200 placeholder:text-taupe focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            />
          </form>
          {hasQuery ? null : (
            <p className="mt-4 text-sm text-taupe">
              Type to search our catalogue
            </p>
          )}
        </div>
      </section>

      {hasQuery && results.length > 0 ? (
        <ProductGrid products={results} />
      ) : null}

      {hasQuery && results.length === 0 ? (
        <section aria-label="Search results" className="bg-secondary">
          <div className="mx-auto max-w-content px-6 pt-12 md:pt-16">
            <div className="border border-border bg-background p-8 text-center">
              <FadeRise>
                <p className="font-heading text-2xl text-foreground">
                  {`No pieces match '${q}'`}
                </p>
                <Link
                  href="/collections"
                  className="mt-4 inline-flex min-h-11 items-center justify-center text-xs font-medium uppercase tracking-label text-foreground transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Back to Collections
                </Link>
              </FadeRise>
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
