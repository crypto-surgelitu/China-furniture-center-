import { FadeRise } from "@/components/home/fade-rise";
import { Button } from "@/components/ui/button";

/**
 * "Load more" control at the foot of the Collections grid (Stitch export
 * screen 7e246978163c4f049fb39e93eddc6705). Static placeholder (owner
 * direction 2026-12-14): pagination lands with the products contract
 * (docs/TASKS.md §6 NEEDS-BACKEND). The wrapper continues the product grid's
 * stone band so the section reads as one surface.
 */
export function LoadMoreButton() {
  return (
    <div className="bg-secondary pb-16 md:pb-24">
      <FadeRise>
        <div className="mx-auto flex max-w-content justify-center px-6">
          <Button type="button" variant="outline" className="min-h-11 px-8">
            Load more
          </Button>
        </div>
      </FadeRise>
    </div>
  );
}
