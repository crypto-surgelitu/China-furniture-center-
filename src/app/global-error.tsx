"use client";

// Root error boundary for the App Router. Renders when an error escapes the
// root layout, so it must provide its own <html>/<body> — the layout, fonts
// and metadata are not available here. Reports the error to Sentry, then
// shows a minimal branded fallback using only project tokens (DESIGN.md §3:
// ivory background, charcoal text, brand-red primary action).
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground font-body">
        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
          <h1 className="font-heading text-headline-lg text-foreground">
            Something went wrong
          </h1>
          <p className="max-w-md text-body-md text-taupe">
            The page could not be loaded. Please try again.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-6 font-medium text-primary-foreground transition-colors duration-300 hover:bg-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-sm border border-charcoal px-6 font-medium text-charcoal transition-colors duration-300 hover:border-primary hover:bg-primary hover:text-primary-foreground motion-reduce:transition-none"
            >
              Return home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
