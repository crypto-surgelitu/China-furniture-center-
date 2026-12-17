import Image from "next/image";
import Link from "next/link";
import { LogOut } from "lucide-react";

import { signOut } from "@/server/auth-actions";

/**
 * Shared admin top header (Phase 3.6, Stitch export "Shared Admin Top
 * Header"): fixed ivory bar — logo left (links Home, DESIGN §2), staff
 * identity and Sign out right. signOut() is the real server action (clears
 * the session, then redirects to /admin/login). "[ADMIN NAME]" stays the
 * DESIGN §11 bracketed placeholder because the staff contract exposes no
 * name field (docs/TASKS.md §7).
 */
export function AdminTopHeader() {
  return (
    <header className="fixed top-0 right-0 left-0 z-40 flex h-16 items-center justify-between border-b border-hairline bg-ivory px-4 md:px-6">
      <Link
        href="/"
        className="flex items-center gap-3 p-1 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Image
          src="/brand/foshan_logo_mark_transparent.png"
          alt="Foshan Furniture Industry Limited"
          width={492}
          height={491}
          sizes="(min-width: 768px) 48px, 40px"
          className="h-10 w-auto object-contain md:h-12"
        />
        <span className="hidden flex-col sm:flex">
          <span className="font-heading text-2xl leading-none text-charcoal">
            FOSHAN Admin
          </span>
          <span className="text-sm text-taupe">Showroom Management</span>
        </span>
      </Link>
      <div className="flex items-center gap-3 md:gap-5">
        <div className="flex items-center gap-3">
          <span className="hidden text-sm font-medium text-charcoal sm:inline">
            [ADMIN NAME]
          </span>
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full border border-hairline bg-stone text-xs font-medium tracking-label text-charcoal"
          >
            AN
          </span>
        </div>
        <div className="h-5 w-px bg-hairline" aria-hidden="true" />
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-1.5 px-1 text-xs font-medium tracking-label text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <LogOut className="size-4" strokeWidth={1.5} aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
