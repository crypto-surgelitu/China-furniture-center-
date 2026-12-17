"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Fade-and-rise reveal shared by the public sections — DESIGN.md §6
 * (400–600ms fade-and-rise on scroll; 500ms here, easeOut, reveal once).
 *
 * prefers-reduced-motion is handled by framer-motion's `reducedMotion="user"`:
 * the y-rise (transform) is disabled for those users and a plain fade remains.
 * The previous `useReducedMotion()` early-return rendered a different tree on
 * the server than on a reduced-motion client (the hook initialises from
 * matchMedia during the client's first render), causing a hydration mismatch
 * (frontend-auditor 2026-12-14). MotionConfig keeps the markup identical on
 * both sides and only affects animation resolution at runtime.
 *
 * Phase 5.1 (luxury polish): `delay` staggers siblings (Home featured cards,
 * Collections grid) and `x` adds a gentle horizontal slide for section
 * headings (About). Both stay inside the DESIGN.md §6 motion budget.
 */
type FadeRiseProps = {
  children: ReactNode;
  /** Stagger offset in seconds (0 = on reveal). */
  delay?: number;
  /** Horizontal slide-in offset in px (0 = pure fade-and-rise). */
  x?: number;
  className?: string;
};

export function FadeRise({ children, delay = 0, x = 0, className }: FadeRiseProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 20, x }}
        whileInView={{ opacity: 1, y: 0, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: "easeOut", delay }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
