import { FadeRise } from "@/components/home/fade-rise";

/**
 * Sub-category chips for the Collections screen (Stitch export screen
 * 7e246978163c4f049fb39e93eddc6705). Static placeholders (owner direction
 * 2026-12-14) — no filtering is wired until the products contract lands
 * (docs/TASKS.md §6 NEEDS-BACKEND). Active/inactive styling is owner-specified;
 * chip typography is the DESIGN.md §4 small uppercase label pattern.
 */

const subCategories = [
  "All items",
  "Living room",
  "Bedroom",
  "Executive",
  "Dining",
  "Balcony",
] as const;

const chipClasses =
  "inline-flex min-h-11 items-center rounded-full px-5 text-xs font-medium uppercase tracking-label transition-colors duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function SubCategoryChips() {
  return (
    <section aria-label="Sub-categories" className="bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 pb-8 md:pb-10">
          <div className="flex flex-wrap gap-3">
            {subCategories.map((chip, index) => {
              const active = index === 0;
              return (
                <button
                  key={chip}
                  type="button"
                  aria-pressed={active}
                  className={
                    active
                      ? `${chipClasses} bg-foreground text-background`
                      : `${chipClasses} border border-border bg-background text-foreground hover:border-primary hover:text-primary`
                  }
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
