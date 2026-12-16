import { NotFoundContent } from "@/components/shared/NotFoundContent";

/**
 * 404 boundary for this segment (Phase 3.5b security audit finding): an
 * unknown collection category throws notFound() here, and the boundary must
 * live INSIDE the segment — a group-level (public)/not-found.tsx compiles to
 * a non-rendering stub in production and the root boundary streams blank
 * under PPR. Chrome comes from (public)/layout.tsx, so this renders content
 * only. Convention: every segment that calls notFound() needs its own file
 * here.
 */
export default function CategoryNotFound() {
  return <NotFoundContent />;
}
