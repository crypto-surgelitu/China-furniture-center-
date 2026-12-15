import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { LoginForm } from "./login-form";

/**
 * Admin login (DESIGN.md §9 screen 7, placeholder build). Server wrapper
 * around the client LoginForm so the server-action import stays out of this
 * page's prerender graph. Staff-only email/password sign-in through Supabase
 * Auth. The shared public navbar/footer still render here until the (public)
 * route-group move (docs/TASKS.md §7).
 */

export const metadata: Metadata = {
  title: "Admin sign in — Foshan Furniture Industry Limited",
  robots: { index: false },
};

export default function AdminLoginPage() {
  return (
    <main>
      <div className="mx-auto flex max-w-content flex-col items-center px-6 py-16 md:py-24">
        <Link href="/" className="mb-8 inline-block">
          <Image
            src="/brand/foshan_logo_mark_transparent.png"
            alt="Foshan Furniture Industry Limited"
            width={492}
            height={491}
            className="h-12 w-auto object-contain md:h-14"
          />
        </Link>
        <LoginForm />
      </div>
    </main>
  );
}
