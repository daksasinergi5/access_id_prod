"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiOutlineBars3, HiOutlineXMark } from "react-icons/hi2";
import { localizedHref, switchLocalePath, type Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

type NavItem = {
  id: string;
  label: string;
  href: string;
};

type Props = {
  locale: Locale;
  messages: Messages;
  navItems: NavItem[];
  wordmark: string;
};

export function SiteHeader({ locale, messages, navItems, wordmark }: Props) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;

    // Fallback light-dismiss for Safari / browsers without <dialog closedby="any">
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const handleClick = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      };
      dialog.addEventListener("click", handleClick);
      return () => dialog.removeEventListener("click", handleClick);
    }
  }, []);

  const openMenu = () => {
    drawerRef.current?.showModal();
  };

  const closeMenu = () => {
    drawerRef.current?.close();
  };

  const otherLocale: Locale = locale === "id" ? "en" : "id";
  const switchedPath = switchLocalePath(pathname || `/${locale}`, otherLocale);

  return (
    <header className="sticky top-0 z-40 bg-canvas border-b border-border">
      <div className="section-container flex items-center justify-between h-16 md:h-20 gap-4">
        <Link
          href={localizedHref(locale, "/")}
          aria-label="Access Indonesia"
          className="inline-flex items-center min-h-[44px] py-1.5 shrink-0"
        >
          <img
            src="/brand/logo-fc.png"
            alt="Access Indonesia"
            width={238}
            height={81}
            className="h-9 md:h-10 w-auto object-contain"
          />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => {
            const target = localizedHref(locale, item.href);
            const isActive =
              pathname === target ||
              (item.href !== "/" && pathname?.startsWith(`${target}/`));
            return (
              <Link
                key={item.id}
                href={target}
                aria-current={isActive ? "page" : undefined}
                className={`relative py-2 text-sm font-medium transition-colors duration-200 ${
                  isActive ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-0 h-[2px] bg-brand transition-transform duration-200 origin-left ${
                    isActive ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href={switchedPath}
            hrefLang={otherLocale}
            aria-label={locale === "id" ? "Switch language to English" : "Ganti bahasa ke Indonesia"}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-2.5 text-xs font-semibold tracking-wider uppercase border border-border text-ink hover:border-ink transition-colors rounded-[var(--radius-public)]"
          >
            {locale === "id" ? "EN" : "ID"}
          </Link>

          <Link
            href={localizedHref(locale, "/contact")}
            className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-5 bg-brand-navy text-white text-sm font-semibold tracking-[-0.01em] hover:bg-brand transition-colors duration-200 rounded-[var(--radius-public)]"
          >
            {messages.nav.startProject}
          </Link>

          <button
            type="button"
            onClick={openMenu}
            aria-haspopup="dialog"
            aria-controls="mobile-nav-dialog"
            className="lg:hidden inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)]"
          >
            <HiOutlineBars3 aria-hidden="true" className="w-5 h-5" />
            <span>{messages.nav.menu}</span>
          </button>
        </div>
      </div>

      {/* Native Accessible Mobile Navigation Drawer (<dialog closedby="any">) */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-dialog"
        aria-labelledby="mobile-nav-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-sm bg-ink text-canvas p-0 border-l border-[#2c2b29]"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-6 h-16 border-b border-[#2c2b29]">
            <h2 id="mobile-nav-title" className="inline-flex items-center">
              <img
                src="/brand/logo-wh.png"
                alt={wordmark || "Access Indonesia"}
                width={239}
                height={81}
                className="h-8 w-auto object-contain"
              />
            </h2>
            <button
              type="button"
              onClick={closeMenu}
              className="inline-flex items-center gap-1.5 min-w-[44px] min-h-[44px] px-3 text-sm font-semibold border border-[#3a3936] text-canvas hover:border-canvas transition-colors rounded-[var(--radius-public)]"
            >
              <HiOutlineXMark aria-hidden="true" className="w-5 h-5" />
              <span>{messages.nav.close}</span>
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-1">
            <Link
              href={localizedHref(locale, "/")}
              onClick={closeMenu}
              className="py-3.5 border-b border-[#262523] font-display text-2xl font-semibold text-canvas hover:text-brand transition-colors"
            >
              {messages.nav.home}
            </Link>
            {navItems.map((item) => (
              <Link
                key={item.id}
                href={localizedHref(locale, item.href)}
                onClick={closeMenu}
                className="py-3.5 border-b border-[#262523] font-display text-2xl font-semibold text-canvas hover:text-brand transition-colors"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={localizedHref(locale, "/contact")}
              onClick={closeMenu}
              className="mt-6 inline-flex items-center justify-center min-h-[48px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)]"
            >
              {messages.nav.startProject}
            </Link>
          </nav>

          <div className="px-6 py-5 border-t border-[#2c2b29] flex items-center justify-between text-xs text-[#b8b5ae]">
            <span>{messages.brand.tagline}</span>
            <Link
              href={switchedPath}
              onClick={closeMenu}
              className="underline underline-offset-4 text-canvas font-semibold"
            >
              {locale === "id" ? "English" : "Bahasa Indonesia"}
            </Link>
          </div>
        </div>
      </dialog>
    </header>
  );
}
