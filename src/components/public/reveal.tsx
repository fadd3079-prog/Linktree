"use client";

import { m } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  delay = 0,
  immediate = false,
}: {
  children: ReactNode;
  delay?: number;
  /** Keeps LCP elements at opacity 1 on first paint while preserving gentle motion. */
  immediate?: boolean;
}) {
  return (
    <m.div
      initial={immediate ? { y: 6, scale: 0.985 } : { opacity: 0, y: 10 }}
      animate={immediate ? { y: 0, scale: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: immediate ? 0.32 : 0.38, delay, ease: EASE }}
    >
      {children}
    </m.div>
  );
}
