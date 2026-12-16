import { Suspense } from "react";

import { NotFoundContent } from "@/components/shared/NotFoundContent";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

/**
 * Root 404 (Phase 3.5b). Unmatched URLs render inside the ROOT layout only —
 * route-group layouts never apply to them — so after the public chrome moved
 * to (public)/layout.tsx this file has to mount the chrome itself to keep
 * DESIGN §5a ("identical on every screen") true for the 404 too. Same
 * components, same order and structure as (public)/layout.tsx. Copy stays
 * Next's default wording because no 404 screen was ever specced
 * (DESIGN §8 has none) and inventing one would be a silent scope change.
 * notFound() thrown inside a public page is handled by
 * (public)/not-found.tsx instead (chrome-less, to avoid a double header).
 */
export default function NotFound() {
  return (
    <>
      <Suspense
        fallback={
          <div className="border-b border-border bg-background">
            <div className="h-16 md:h-20" />
          </div>
        }
      >
        <Navbar />
      </Suspense>
      <div className="flex flex-1 flex-col">
        <NotFoundContent />
      </div>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
