import { FadeRise } from "@/components/home/fade-rise";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Collections toolbar — the filter/sort row of the Stitch export (screen
 * 7e246978163c4f049fb39e93eddc6705): category tabs on the left, piece count
 * and sort dropdown on the right. Behaviour is a static placeholder (owner
 * direction 2026-12-14): no filtering or sorting is wired until the products
 * contract lands (docs/TASKS.md §6 NEEDS-BACKEND). Tab typography is the
 * DESIGN.md §4 small uppercase label pattern.
 */

const categoryTabs = [
  "All",
  "Home Furniture",
  "Office Furniture",
  "Outdoor & More",
] as const;

// Select values equal their labels so the trigger always shows the label text.
const sortOptions = ["Featured", "Price L-H", "Price H-L", "Newest"] as const;

// Tabs are 44px-tall tap targets (WCAG 2.5.8) with the underline kept tight
// under the label via items-end + pb-2; focus uses the shadcn token ring
// (frontend-auditor 2026-12-14: HIGH touch target, MEDIUM focus states).
const tabClasses =
  "flex min-h-11 items-end border-b-2 pb-2 whitespace-nowrap text-xs font-medium uppercase tracking-label focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function CollectionsToolbar() {
  return (
    <section aria-label="Filter and sort" className="bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 pt-8 pb-6">
          <div className="flex flex-col gap-6 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Furniture categories"
              className="flex items-center gap-6 overflow-x-auto pb-1"
            >
              {categoryTabs.map((tab, index) => {
                const active = index === 0;
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={active}
                    className={
                      active
                        ? `${tabClasses} border-primary text-primary`
                        : `${tabClasses} border-transparent text-muted-foreground transition-colors duration-200 hover:text-primary`
                    }
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">[XX] pieces</p>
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
