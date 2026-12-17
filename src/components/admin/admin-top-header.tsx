import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LogOut } from "lucide-react";

import { requireStaff } from "@/server/auth";
import { signOut } from "@/server/auth-actions";

/**
 * Shared admin top header (Phase 3.6, Stitch export "Shared Admin Top
 * Header"): fixed ivory bar — logo left (links Home, DESIGN §2), the
 * signed-in staff identity and Sign out right. signOut() is the real server
 * action (clears the session, then redirects to /admin/login). The staff
 * name and initials come from requireStaff() (Auth metadata name, else
 * email local-part; Phase 8.2).
 */
function StaffIdentityFallback() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <span className="hidden h-4 w-14 animate-pulse bg-stone motion-reduce:animate-none sm:inline-block" />
      <span className="size-9 animate-pulse rounded-full border border-hairline bg-stone motion-reduce:animate-none" />
    </div>
  );
}

async function StaffIdentity() {
  // Request-time render inside Suspense: Supabase's session read touches the
  // clock, which Next 16 Cache Components rejects during blocking prerender
  // (same pattern as DashboardData).
  await connection();
  const staff = await requireStaff();
  if (!staff.ok) redirect("/admin/login");

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm font-medium text-charcoal sm:inline">
        {staff.data.displayName}
      </span>
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-full border border-hairline bg-stone text-xs font-medium tracking-label text-charcoal"
      >
        {staff.data.initials}
      </span>
      <span className="sr-only sm:hidden">
        Signed in as {staff.data.displayName}
      </span>
    </div>
  );
}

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
        <Suspense fallback={<StaffIdentityFallback />}>
          <StaffIdentity />
        </Suspense>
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
