import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LoginForm } from "./login-form";

/**
 * Admin login (DESIGN.md §9 screen 7). Replicates the Stitch export: a
 * minimal top bar (logo left, "Back to website" right) over the centred
 * sign-in card. Server wrapper around the client LoginForm so the
 * server-action import stays out of this page's prerender graph. Chrome-free:
 * the (admin) route-group layout keeps the public Navbar/Footer off this
 * route (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Admin Sign In — Foshan Furniture Industry Limited",
  description:
    "Staff sign-in for the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export default function AdminLoginPage() {
  return (
    <>
      <header className="w-full">
        <div className="mx-auto flex max-w-content items-center justify-between px-6 py-6">
          {/* p-1 keeps the 40px mobile logo's hit area at 48px (≥44px
              touch target, DESIGN §10) — same pattern as the public Navbar. */}
          <Link
            href="/"
            className="inline-flex items-center p-1 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Image
              src="/brand/foshan_logo_mark_transparent.png"
              alt="Foshan Furniture Industry Limited"
              width={492}
              height={491}
              sizes="(min-width: 768px) 56px, 40px"
              className="h-10 w-auto object-contain md:h-14"
            />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
            Back to website
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <LoginForm />
      </main>
    </>
  );
}
