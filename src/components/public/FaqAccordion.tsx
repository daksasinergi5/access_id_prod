"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { HiOutlineChevronDown } from "react-icons/hi2";
import { localizedHref, type Locale } from "@/lib/i18n";

export type FaqItem = {
  question: string;
  answer: string;
};

type Props = {
  locale: Locale;
  eyebrow: string;
  heading: string;
  intro?: string;
  items: FaqItem[];
  showContactLink?: boolean;
  surface?: "canvas" | "surface";
};

export function FaqAccordion({
  locale,
  eyebrow,
  heading,
  intro,
  items,
  showContactLink = true,
  surface = "surface",
}: Props) {
  const headingId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [allExpanded, setAllExpanded] = useState(false);

  if (items.length === 0) return null;

  const syncExpandedState = () => {
    const container = listRef.current;
    if (!container) return;
    const allDetails = Array.from(container.querySelectorAll("details"));
    setAllExpanded(allDetails.length > 0 && allDetails.every((d) => d.open));
  };

  const toggleAll = () => {
    const container = listRef.current;
    if (!container) return;
    const nextOpen = !allExpanded;
    for (const details of container.querySelectorAll("details")) {
      details.open = nextOpen;
    }
    setAllExpanded(nextOpen);
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <section
      aria-labelledby={headingId}
      className={`access-accordion section-spacing border-b border-border ${
        surface === "canvas" ? "bg-canvas" : "bg-surface"
      }`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-4 space-y-4">
          <p className="editorial-eyebrow text-muted">{eyebrow}</p>
          <h2 id={headingId} className="editorial-h2 text-ink">
            {heading}
          </h2>
          {intro && (
            <p className="text-sm md:text-base text-muted leading-relaxed">{intro}</p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={toggleAll}
              aria-expanded={allExpanded}
              className="inline-flex items-center justify-center min-h-[44px] px-4 border border-border bg-canvas text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink transition-colors rounded-[var(--radius-public)]"
            >
              {allExpanded
                ? locale === "en"
                  ? "Collapse all"
                  : "Tutup semua"
                : locale === "en"
                  ? "Expand all"
                  : "Buka semua"}
            </button>

            {showContactLink && (
              <Link
                href={localizedHref(locale, "/contact")}
                className="inline-flex items-center min-h-[44px] text-sm font-semibold text-brand-navy underline underline-offset-4 hover:text-brand transition-colors"
              >
                {locale === "en" ? "Ask our producers" : "Tanya tim produksi"}
              </Link>
            )}
          </div>
        </div>

        <div
          ref={listRef}
          className="lg:col-span-8 divide-y divide-border border-t border-b border-border"
        >
          {items.map((item, idx) => (
            <details
              key={`${idx}-${item.question}`}
              onToggle={syncExpandedState}
              className="group py-1"
            >
              <summary className="flex items-start gap-3.5 py-5 min-h-[48px] text-left font-display text-lg md:text-xl font-semibold text-ink hover:text-brand-navy transition-colors">
                <HiOutlineChevronDown
                  aria-hidden="true"
                  className="faq-chevron w-5 h-5 mt-1 shrink-0 text-brand-navy"
                />
                <span>{item.question}</span>
              </summary>
              <div className="pl-8.5 pr-2 pb-6 text-sm md:text-base text-muted leading-relaxed">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
