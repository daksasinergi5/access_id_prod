"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

export function SmoothScrollProvider() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let resizeObserver: ResizeObserver | null = null;

    const destroyLenis = () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };

    const initLenis = () => {
      if (mediaQuery.matches || lenisRef.current) return;

      const lenis = new Lenis({
        autoRaf: true,
        autoResize: true,
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4,
        anchors: {
          offset: -88,
        },
        prevent: (node) =>
          Boolean(
            node.closest("dialog[open], [data-lenis-prevent], iframe, textarea"),
          ),
      });

      lenisRef.current = lenis;

      // Recalculate Lenis scroll limit whenever dynamic content, images, or accordions change page height
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          lenis.resize();
        });
        resizeObserver.observe(document.body);
      }

      // Trigger one recalculation after fonts & images finish settling
      requestAnimationFrame(() => lenis.resize());
    };

    initLenis();

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        destroyLenis();
      } else {
        initLenis();
      }
    };

    const handleLoad = () => {
      lenisRef.current?.resize();
    };

    mediaQuery.addEventListener("change", handleMotionChange);
    window.addEventListener("load", handleLoad);

    return () => {
      mediaQuery.removeEventListener("change", handleMotionChange);
      window.removeEventListener("load", handleLoad);
      destroyLenis();
    };
  }, []);

  // Reset scroll position and recalculate full scroll height on route transitions
  useEffect(() => {
    if (typeof window === "undefined") return;
    const lenis = lenisRef.current;
    if (!lenis) return;

    if (!window.location.hash) {
      lenis.scrollTo(0, { immediate: true });
    }
    const rafId = requestAnimationFrame(() => {
      lenis.resize();
    });
    const timerId = setTimeout(() => {
      lenis.resize();
    }, 250);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [pathname]);

  return null;
}
