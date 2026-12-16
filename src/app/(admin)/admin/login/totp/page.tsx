import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { createSupabaseServerClient } from "@/lib/supabase-server";

import { TotpForm } from "./totp-form";

/**
 * TOTP challenge screen (Phase 3.13, wired in 3.13c) — the 6-digit
 * verification step after a password sign-in (signIn returns redirectTo
 * '/admin/login/totp' when the session is AAL1 with a verified factor).
 * Same chrome as the login screen.
 *
 * The factorId is resolved SERVER-SIDE from the AAL1 session (owner brief,
 * STEP 2.4: `supabase.auth.mfa.listFactors()`) and passed to the form.
 * ⚠️ Documented deviation from AGENTS.md §4 (components call feature
 * contracts, not Supabase): no factors contract exists in the auth actions,
 * and this read is cookie-bound + server-rendered — only the single factorId
 * string (exactly what verifyTotp accepts) crosses to the client. Flagged in
 * docs/TASKS.md §7 so backend can hoist it into a contract later.
 */

export const metadata: Metadata = {
  title: "Two-Factor Verification — Foshan Furniture Industry Limited",
  description:
    "Staff two-factor verification for the Foshan Furniture Industry Limited admin panel.",
  robots: { index: false },
};

export const instant = false;

async function TotpChallenge() {
  await connection();

  let factorId: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.mfa.listFactors();
    const factor =
      data?.totp?.[0] ??
      data?.all?.find(
        (entry) => entry.factor_type === "totp" && entry.status === "verified",
      ) ??
      null;
    factorId = factor?.id ?? null;
  } catch {
    // No session / auth unavailable: the form reports its own honest state.
    factorId = null;
  }

  return <TotpForm factorId={factorId} />;
}

export default function TotpChallengePage() {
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
        <Suspense fallback={<div className="h-96 w-full max-w-md" aria-hidden="true" />}>
          <TotpChallenge />
        </Suspense>
      </main>
    </>
  );
}
