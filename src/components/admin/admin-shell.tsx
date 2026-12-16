import type { ReactNode } from "react";

import { AdminNav } from "./admin-nav";
import { AdminTopHeader } from "./admin-top-header";

/**
 * Shared admin screen frame (Phase 3.6): fixed top header, the ONE AdminNav
 * (fixed 240px sidebar at lg+, snap-scroll strip below lg — docs/DESIGN.md
 * §10 "Admin panel responsive"), then main content offset by the sidebar at
 * lg+ only so the page never scrolls horizontally. Every admin screen
 * renders inside this shell so the responsive logic is decided once; the
 * mount moves into src/app/(admin)/layout.tsx in the F7 admin-shell task.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <>
      <AdminTopHeader />
      <div className="flex min-h-screen flex-col pt-16">
        <AdminNav />
        <main className="flex flex-1 flex-col bg-ivory p-6 md:p-8 lg:ml-60 lg:p-10">
          <div className="mx-auto w-full max-w-content space-y-8 md:space-y-10">
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
