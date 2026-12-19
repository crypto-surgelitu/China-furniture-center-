import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { checkPinCookie } from "@/lib/pin-middleware";

import { ForgotPasswordForm } from "./forgot-password-form";

/**
 * Forgot-password request screen (Phase 3.13, DESIGN.md §9 auth flow). Same
 * chrome as the login screen: minimal top bar (logo left, "Back to website"
 * right) over the centred stone card; the (admin) route-group layout keeps
 * the public Navbar/Footer off this route. The submit action is missing —
 * see the form's NEEDS-BACKEND note and docs/TASKS.md §6.
 *
 * Phase 13k: this sub-route sits under /admin/login and is exempted from the
 * proxy's session redirect, so it carries the same PIN-gate guard as the
 * login page — it must not render before the PIN is verified.
 */

export const metadata: Metadata = {
  title: "Forgot Password — Foshan Furniture Industry Limited",
  description:
    "Request a staff password reset link for the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

// Same route-segment config as the login page: the PIN guard reads request
// cookies, so this route is request-bound under Next 16 cacheComponents.
export const instant = false;

export default async function ForgotPasswordPage() {
  const pinVerified = await checkPinCookie();
  if (!pinVerified) {
    redirect("/admin/gate");
  }

  return (
    <>
      <header className="w-full">
        <div className="mx-auto flex max-w-content items-center justify-between px-6 py-6">
          {/* p-1 keeps the 40px mobile logo's hit area at 48px (≥44px
              touch target, DESIGN §10) — same pattern as the login page. */}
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
        <ForgotPasswordForm />
      </main>
    </>
  );
}
