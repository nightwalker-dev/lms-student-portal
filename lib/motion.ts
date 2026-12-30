import type { Transition, Variants } from "framer-motion";

/**
 * Single source of truth for TTSP motion tokens (PRD §8).
 * Every animated component imports from this file and respects prefers-reduced-motion.
 */
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;
export const MOTION_EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const MOTION_SPRING: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 24,
};

export const MOTION_DURATION = {
  fast: 0.16,
  base: 0.24,
  slow: 0.32,
  spatial: 0.7,
} as const;

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.04,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
  },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 6,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE },
  },
};
