"use client";

import * as React from "react";
import { LazyMotion, MotionConfig } from "framer-motion";

// Loaded on demand: the site's `m` components render straight away and start
// animating once this chunk arrives. Above-the-fold entrances use CSS
// keyframes, so nothing visible waits on it.
const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

/**
 * Site-wide motion settings: honour the OS "reduce motion" preference
 * (transforms and layout animation are skipped, opacity fades remain), and
 * load framer-motion's animation engine lazily rather than on first paint.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
