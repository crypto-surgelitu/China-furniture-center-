"use client";

import { Button } from "@/components/ui/button";

/**
 * Dashboard error state (owner step 3.4): one generic banner plus a retry —
 * no internal error text, stack or digest ever reaches the UI (AGENTS.md
 * §7); Next logs the details server-side. A deliberate bare screen: an
 * error boundary cannot render the server-only AdminShell, and the retry
 * returns straight into the framed dashboard.
 */
export default function AdminDashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-content flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-xs font-medium tracking-label text-taupe">Error</p>
      <h1 className="font-heading text-3xl tracking-tight text-charcoal">
        Something went wrong.
      </h1>
      <p className="max-w-md text-sm text-taupe">Please try again.</p>
      <Button type="button" onClick={reset} className="mt-3 tracking-label">
        Try again
      </Button>
    </main>
  );
}
