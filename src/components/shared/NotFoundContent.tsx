/**
 * The 404 message body, shared by both not-found boundaries so the copy
 * cannot drift between them: the root src/app/not-found.tsx mounts the public
 * chrome itself around this content (unmatched URLs render in the root layout
 * only — route-group layouts never apply), while
 * src/app/(public)/not-found.tsx renders JUST this content because
 * (public)/layout.tsx already provides the chrome when notFound() fires inside
 * a public page (unknown product slug or collection).
 */
export function NotFoundContent() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center md:py-24">
      <p className="text-xs uppercase tracking-label text-taupe">404</p>
      <h1 className="mt-3 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
        This page could not be found.
      </h1>
    </main>
  );
}
