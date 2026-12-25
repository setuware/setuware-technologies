"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";

/**
 * Inertial smooth scrolling (Lenis) — the weighted, decelerating scroll that
 * premium sites have. Native scroll is kept for touch devices and for anyone
 * who asks the OS for reduced motion, and anchor links still work.
 *
 * Every new page opens at the top. Back and forward keep the browser's
 * restored position, and links to an anchor (`/page#section`) are left alone.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  // The admin portal scrolls natively: Lenis takes over the wheel for the
  // whole window, which stops the sidebar and other inner panels scrolling.
  const admin = pathname?.startsWith("/admin") ?? false;
  const lenisRef = React.useRef<Lenis | null>(null);
  const historyNav = React.useRef(false);
  const firstRender = React.useRef(true);

  React.useEffect(() => {
    const onPopState = () => {
      historyNav.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Marks the page while it scrolls, so section backdrops can hold still and
  // leave the frame budget to the scroll itself (see `.section-backdrop`).
  React.useEffect(() => {
    if (admin) return;
    const html = document.documentElement;
    let timer = 0;
    const onScroll = () => {
      if (!timer) html.dataset.scrolling = "";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = 0;
        delete html.dataset.scrolling;
      }, 160);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
      delete html.dataset.scrolling;
    };
  }, [admin]);

  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (historyNav.current) {
      historyNav.current = false;
      return;
    }
    if (window.location.hash) return;

    const toTop = () => {
      lenisRef.current?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };
    toTop();
    // Once more after the new page has painted, in case it streamed in late.
    const frame = requestAnimationFrame(toTop);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  React.useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduce || coarse || admin) return;

    // `scroll-behavior: smooth` on <html> fights Lenis; hand control to it.
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";

    // Lenis is only needed on desktop with a mouse, so it loads after the
    // page is interactive instead of shipping in every page's first bundle.
    let lenis: Lenis | null = null;
    let frame = 0;
    let cancelled = false;
    void import("lenis").then(({ default: LenisClass }) => {
      if (cancelled) return;
      lenis = new LenisClass({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        // Panels with their own scroll (chat, menus, dialogs) scroll natively
        // under the pointer instead of the page.
        allowNestedScroll: true,
        anchors: { offset: -96 },
      });
      lenisRef.current = lenis;
      const raf = (time: number) => {
        lenis?.raf(time);
        frame = requestAnimationFrame(raf);
      };
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lenisRef.current = null;
      html.style.scrollBehavior = previous;
    };
  }, [admin]);

  return null;
}
