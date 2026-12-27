import type { Transition, Variants } from "motion/react";

/** Signature NityoBazar easing — quick departure, gentle settle. */
export const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const motionTransition = (delay = 0, duration = 0.6): Transition => ({
  duration,
  delay,
  ease: EASE_OUT_EXPO,
});

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: motionTransition(0, 0.65) },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.09, delayChildren: 0.08 },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: motionTransition(0, 0.55) },
};
