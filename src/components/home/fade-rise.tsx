"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Fade-and-rise reveal shared by the Home sections — DESIGN.md §6
 * (400–600ms fade-and-rise on scroll; 500ms here, reveal once). The effect is
 * skipped entirely under prefers-reduced-motion (AGENTS.md §6).
 */
export function FadeRise({ children }: { children: ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      {children}
    </motion.div>
  );
}
