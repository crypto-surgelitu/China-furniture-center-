import Link from "next/link";

import { FadeRise } from "@/components/home/fade-rise";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/features/categories/types";

/**
 * Collections toolbar — the filter/sort row of the Stitch export (screen
 * 7e246978163c4f049fb39e93eddc6705): category tabs on the left, piece count
 * and sort dropdown on the right. Tab typography is the DESIGN.md §4 small
 * uppercase label pattern.
 *
 * Phase 3.4 (owner wiring): the tabs render the backend categories
 * (getCategories, passed by the page) as links — "All" → /collections, each
 * category → /collections/{slug} — so filtering is real server-side
 * navigation to the category pages (docs/TASKS.md §6 filter contract). The
 * piece count is the fetched catalogue length. `undefined` props (no
 * Supabase configured) keep the Phase-2 static labels: "All" still links to
 * /collections (which renders without a backend), while the category labels
 * render inert — in no-backend mode the category route notFounds
 * (getCategories returns []), so linking them would 404 (frontend-auditor
 * CRITICAL 2026-12-15). An array — including an empty one — is real data.
 * Sort stays static: the getProducts contract has no sort option yet
 * (deferred, report note).
 */

const staticTabs = [
  "All",
  "Home Furniture",
  "Office Furniture",
  "Outdoor & More",
] as const;

// Select values equal their labels so the trigger always shows the label text.
const sortOptions = ["Featured", "Price L-H", "Price H-L", "Newest"] as const;

// Tabs are 44px-tall tap targets (WCAG 2.5.8) with the underline kept tight
// under the label via items-end + pb-2. Mobile width comes from pr-5 (right
// padding only): the label/underline stay flush with the left content edge
// (hero, grid — frontend-auditor re-verification MEDIUM 2026-12-15 caught
// px-2.5 indenting the first tab 10px inboard) while "All" still boxes to
// ≥44px; released at md so desktop spacing stays gap-driven
// (frontend-auditor 2026-12-15 HIGH). Focus uses the shadcn token ring
// (frontend-auditor 2026-12-14: HIGH touch target, MEDIUM focus states).
const tabClasses =
  "flex min-h-11 items-end border-b-2 pr-5 pb-2 whitespace-nowrap text-xs font-medium uppercase tracking-label focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:pr-0";

const activeTabClasses = `${tabClasses} border-primary text-primary`;
const inactiveTabClasses = `${tabClasses} border-transparent text-muted-foreground transition-colors duration-200 hover:text-primary`;
// Inert labels (no-backend static mode) get no hover/focus affordance — they
// are not interactive.
const inertTabClasses = `${tabClasses} border-transparent text-muted-foreground`;

type ToolbarTab = {
  label: string;
  /** Undefined = inert label (static no-backend mode; see doc comment). */
  href?: string;
  active: boolean;
};

export function CollectionsToolbar({
  categories,
  count,
  activeSlug,
}: {
  categories?: Category[];
  count?: number;
  activeSlug?: string | null;
}) {
  const tabs: ToolbarTab[] =
    categories === undefined
      ? staticTabs.map((label, index) => ({
          label,
          // Only "All" is a real route without a backend; the category
          // labels stay inert (their route notFounds — see doc comment).
          href: index === 0 ? "/collections" : undefined,
          active: index === 0,
        }))
      : [
          { label: "All", href: "/collections", active: activeSlug == null },
          ...categories.map((category) => ({
            label: category.name,
            href: `/collections/${category.slug}`,
            active: activeSlug === category.slug,
          })),
        ];

  return (
    <section aria-label="Filter and sort" className="bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 pt-8 pb-6">
          <div className="flex flex-col gap-6 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
            <nav
              aria-label="Furniture categories"
              className="flex items-center gap-6 overflow-x-auto pb-1"
            >
              {tabs.map((tab) =>
                tab.href !== undefined ? (
                  <Link
                    key={tab.label}
                    href={tab.href}
                    aria-current={tab.active ? "page" : undefined}
                    className={
                      tab.active ? activeTabClasses : inactiveTabClasses
                    }
                  >
                    {tab.label}
                  </Link>
                ) : (
                  <span
                    key={tab.label}
                    className={
                      tab.active ? activeTabClasses : inertTabClasses
                    }
                  >
                    {tab.label}
                  </span>
                ),
              )}
            </nav>

            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                {count === undefined ? "[XX] pieces" : `${count} ${count === 1 ? "piece" : "pieces"}`}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Sort:</span>
                <Select defaultValue="Featured">
                  <SelectTrigger className="min-h-11" aria-label="Sort">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sortOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
