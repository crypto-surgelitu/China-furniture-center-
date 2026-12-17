import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ResetPasswordForm } from "./reset-password-form";

/**
 * Reset-password screen (Phase 3.13, DESIGN.md §9 auth flow) — the target of
 * the emailed recovery link, consuming the Supabase recovery session. It
 * lives at src/app/(admin)/reset-password/ (URL /reset-password, outside the
 * /admin URL space) on purpose: src/proxy.ts redirects SIGNED-OUT /admin/*
 * requests to /admin/login, and this screen must load signed out to consume
 * the recovery session (owner brief, STEP 2 note; the brief's stage list
 * names this exact path). Same chrome as the login screen. The form is wired
 * to `updatePassword` (Phase 4.1b).
 */

export const metadata: Metadata = {
  title: "Reset Password — Foshan Furniture Industry Limited",
  description:
    "Set a new staff password for the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export default function ResetPasswordPage() {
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
        <ResetPasswordForm />
      </main>
    </>
  );
}
