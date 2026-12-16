import { Suspense } from "react";
import type { ReactNode } from "react";

import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

/**
 * Public chrome (DESIGN.md §5.1 and §5a): Navbar + Footer + floating
 * WhatsApp button on every public route. Moved here from the root layout in
 * the Phase 3.5b route-group split so /admin/* renders without public
 * chrome — URLs are unchanged because (...) groups are non-URL. The Navbar
 * stays wrapped in Suspense with the CLS-safe fallback box (Next 16
 * cacheComponents + usePathname; docs/TASKS.md §7, 2026-12-14 record).
 */
export default function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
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
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
