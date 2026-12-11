"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Decorative press feedback for otherwise static cards: the card lifts slightly
 * on hover (pointer devices) and on tap/press (touch), then settles back.
 * Hover is filtered out on touch by motion's own pointer-type check, so the
 * lift never sticks after a tap on mobile.
 */
export function InteractiveCard({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      whileHover={reduceMotion ? undefined : { y: -4 }}
      whileTap={reduceMotion ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
      className={cn("relative transition-shadow duration-200 hover:shadow-md", className)}
    >
      {children}
    </motion.div>
  );
}
