"use client";

import * as React from "react";
import { LazyMotion, MotionConfig } from "framer-motion";

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

/**
 * Site-wide motion settings: honour the OS "reduce motion" preference
 * (transforms and layout animation are skipped, opacity fades remain).
 *
 * Components use the lightweight `m` element; the animation engine itself
 * loads as a separate chunk once the page is up.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
