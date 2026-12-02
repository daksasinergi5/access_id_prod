"use client";

import { useEffect, useRef, useState } from "react";
import { HiOutlineArrowUp } from "react-icons/hi2";
import type { Locale } from "@/lib/i18n";

function scrollTopAsync(): Promise<void> {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const result = window.scrollTo({
    top: 0,
    behavior: reduced ? "auto" : "smooth",
  }) as unknown;

  if (result instanceof Promise) {
    return result;
  }

  return new Promise((resolve) => {
    if (window.scrollY <= 2 || reduced) {
      resolve();
      return;
    }
    let timeoutId: ReturnType<typeof setTimeout>;
    const finish = () => {
      clearTimeout(timeoutId);
      window.removeEventListener("scrollend", finish);
      window.removeEventListener("scroll", onScroll);
      resolve();
    };
    const onScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(finish, 120);
    };
    window.addEventListener("scrollend", finish, { once: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    timeoutId = setTimeout(finish, 120);
  });
}

export function BackToTopButton({ locale }: { locale: Locale }) {
  const [visible, setVisible] = useState(false);
  const scrollOpRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 560);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  const handleClick = async () => {
    const opId = ++scrollOpRef.current;
    await scrollTopAsync();
    if (opId !== scrollOpRef.current) return;
    const main = document.getElementById("main-content");
    main?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={locale === "en" ? "Scroll back to top" : "Kembali ke atas halaman"}
      className="fixed bottom-6 right-5 z-30 inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3.5 bg-ink text-canvas border border-[#3a3936] text-xs font-semibold tracking-wider uppercase hover:bg-brand hover:border-brand transition-colors rounded-[var(--radius-public)]"
    >
      <HiOutlineArrowUp aria-hidden="true" className="w-4 h-4" />
      <span>{locale === "en" ? "Top" : "Atas"}</span>
    </button>
  );
}
