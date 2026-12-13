"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Fade-and-rise reveal shared by the Home sections — DESIGN.md §6
 * (400–600ms fade-and-rise on scroll; 500ms here, reveal once).
 *
 * prefers-reduced-motion is handled by framer-motion's `reducedMotion="user"`:
 * the y-rise (transform) is disabled for those users and a plain fade remains.
 * The previous `useReducedMotion()` early-return rendered a different tree on
 * the server than on a reduced-motion client (the hook initialises from
 * matchMedia during the client's first render), causing a hydration mismatch
 * (frontend-auditor 2026-12-14). MotionConfig keeps the markup identical on
 * both sides and only affects animation resolution at runtime.
 */
export function FadeRise({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
