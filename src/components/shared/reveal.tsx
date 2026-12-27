"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before animating (use small values for stagger). */
  delay?: number;
  /** Initial vertical offset in pixels. */
  y?: number;
  id?: string;
};

/**
 * Scroll-triggered entrance animation (runs once).
 *
 * The markup is identical on the server and client (no reduced-motion branch),
 * so hydration never leaves stale inline styles behind. Visitors who prefer
 * reduced motion get the content statically: the `[data-reveal]` rule in
 * globals.css overrides the inline opacity/transform with `!important`, and
 * `<MotionConfig reducedMotion="user">` disables Motion transforms globally.
 */
export function Reveal({ children, className, delay = 0, y = 20, id }: RevealProps) {
  return (
    <motion.div
      id={id}
      data-reveal=""
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
