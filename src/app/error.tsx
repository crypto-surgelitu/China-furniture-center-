"use client";

/**
 * Root 500 boundary (Phase 6, "ultimate launch pass"). Renders inside the
 * chrome-free root layout, so it carries its own quiet brand treatment —
 * serif heading on ivory, tokens only (DESIGN §3/§4). The Try Again action
 * reloads the route per the owner brief (a full reload, not the boundary's
 * `reset()`, so the whole document — fonts, data subtree — is rebuilt).
 * Error details are deliberately never shown (AGENTS §7).
 */
export default function Error() {
  return (
    <main className="flex flex-1 items-center justify-center bg-ivory px-6 py-16">
      <div className="max-w-md text-center">
        <p className="text-xs font-medium tracking-label text-taupe">500</p>
        <h1 className="mt-3 font-heading text-4xl tracking-tight text-charcoal">
          Something went wrong
        </h1>
        <p className="mt-4 text-sm text-taupe">
          An unexpected error occurred. Please try again — if the problem
          continues, contact us and we will assist.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 inline-flex min-h-11 items-center justify-center rounded-lg border border-charcoal px-6 text-sm text-charcoal transition-colors duration-200 hover:border-brand-red hover:bg-brand-red hover:text-white focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
