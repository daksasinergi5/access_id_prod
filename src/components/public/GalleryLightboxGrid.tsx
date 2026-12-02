"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

export type GalleryAlbumItem = {
  id: string;
  slug: string;
  name: string;
};

export type GalleryPhotoItem = {
  id: string;
  title: string;
  caption: string;
  location: string;
  year: number;
  albumSlug: string;
  albumName: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  isDevPlaceholder: boolean;
};

type Props = {
  locale: Locale;
  albums: GalleryAlbumItem[];
  items: GalleryPhotoItem[];
  initialAlbum?: string;
};

export function GalleryLightboxGrid({ locale, albums, items, initialAlbum = "" }: Props) {
  const [selectedAlbum, setSelectedAlbum] = useState(initialAlbum);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStartX = useRef<number | null>(null);

  const visibleItems = selectedAlbum
    ? items.filter((item) => item.albumSlug === selectedAlbum)
    : items;

  const openLightbox = (index: number) => {
    setActiveIndex(index);
    dialogRef.current?.showModal();
  };

  const closeLightbox = useCallback(() => {
    dialogRef.current?.close();
    setActiveIndex(null);
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || visibleItems.length === 0) return prev;
      return (prev - 1 + visibleItems.length) % visibleItems.length;
    });
  }, [visibleItems.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || visibleItems.length === 0) return prev;
      return (prev + 1) % visibleItems.length;
    });
  }, [visibleItems.length]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => setActiveIndex(null);
    dialog.addEventListener("close", handleClose);

    // Keyboard Left / Right navigation inside open lightbox
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!dialog.open) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        showPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        showNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Safari / fallback light-dismiss when <dialog closedby="any"> is unsupported
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const handleBackdropClick = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      };
      dialog.addEventListener("click", handleBackdropClick);
      cleanupFallback = () => dialog.removeEventListener("click", handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      window.removeEventListener("keydown", handleKeyDown);
      cleanupFallback?.();
    };
  }, [showPrev, showNext]);

  const activeItem = activeIndex !== null ? visibleItems[activeIndex] ?? null : null;

  return (
    <div className="space-y-10">
      {/* CMS-Controlled Category Filters */}
      <div
        role="tablist"
        aria-label={locale === "en" ? "Gallery categories" : "Kategori galeri"}
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedAlbum === ""}
          onClick={() => setSelectedAlbum("")}
          className={`min-h-[44px] px-5 text-sm font-semibold border transition-colors rounded-[var(--radius-public)] ${
            selectedAlbum === ""
              ? "bg-ink text-canvas border-ink"
              : "bg-surface text-ink border-border hover:border-ink"
          }`}
        >
          {locale === "en" ? "All" : "Semua"} ({items.length})
        </button>
        {albums.map((album) => {
          const count = items.filter((i) => i.albumSlug === album.slug).length;
          const active = selectedAlbum === album.slug;
          return (
            <button
              key={album.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedAlbum(album.slug)}
              className={`min-h-[44px] px-5 text-sm font-semibold border transition-colors rounded-[var(--radius-public)] ${
                active
                  ? "bg-ink text-canvas border-ink"
                  : "bg-surface text-ink border-border hover:border-ink"
              }`}
            >
              {album.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Responsive Masonry Columns */}
      {visibleItems.length === 0 ? (
        <div className="p-10 border border-border bg-canvas text-center space-y-3">
          <p className="text-ink font-semibold">
            {locale === "en"
              ? "No visual documentation in this category yet."
              : "Belum ada dokumentasi visual pada kategori ini."}
          </p>
          <button
            type="button"
            onClick={() => setSelectedAlbum("")}
            className="min-h-[44px] px-5 bg-ink text-canvas text-sm font-semibold rounded-[var(--radius-public)]"
          >
            {locale === "en" ? "Show all documentation" : "Tampilkan semua dokumentasi"}
          </button>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {visibleItems.map((item, idx) => (
            <figure
              key={item.id}
              className="break-inside-avoid bg-canvas border border-border overflow-hidden rounded-[var(--radius-public)]"
            >
              <button
                type="button"
                onClick={() => openLightbox(idx)}
                aria-label={`${locale === "en" ? "Inspect image" : "Lihat foto penuh"}: ${item.title}`}
                className="group block w-full text-left focus-visible:outline-offset-[-2px]"
              >
                <div className="overflow-hidden bg-ink">
                  <img
                    src={item.url}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    loading={idx < 3 ? undefined : "lazy"}
                    className="w-full h-auto object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="p-4 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {item.albumName} / {item.location} / {item.year}
                  </p>
                  <p className="font-display text-base font-semibold text-ink group-hover:text-brand transition-colors">
                    {item.title}
                  </p>
                  {item.caption && (
                    <p className="text-xs text-muted leading-relaxed">{item.caption}</p>
                  )}
                </figcaption>
              </button>
            </figure>
          ))}
        </div>
      )}

      {/* Fullscreen Native Modal Lightbox (<dialog closedby="any">) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="lightbox-title"
        {...({ closedby: "any" } as Record<string, string>)}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) > 48) {
            if (delta > 0) showPrev();
            else showNext();
          }
        }}
        className="m-auto w-[min(96vw,1120px)] max-h-[94dvh] bg-ink text-canvas p-0 border border-[#32302d] rounded-[var(--radius-public)]"
      >
        {activeItem && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#2c2b29]">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-[#b8b5ae]">
                  {activeItem.albumName} / {activeItem.location} / {activeItem.year}
                </p>
                <h2 id="lightbox-title" className="font-display text-lg font-semibold truncate">
                  {activeItem.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs tabular-nums text-[#b8b5ae] px-2">
                  {(activeIndex ?? 0) + 1} / {visibleItems.length}
                </span>
                <button
                  type="button"
                  onClick={closeLightbox}
                  className="min-w-[44px] min-h-[44px] px-3.5 border border-[#4a4844] text-sm font-semibold text-canvas hover:border-canvas rounded-[var(--radius-public)]"
                >
                  {locale === "en" ? "Close" : "Tutup"}
                </button>
              </div>
            </div>

            <div className="relative bg-black flex items-center justify-center max-h-[68dvh] overflow-hidden">
              <img
                src={activeItem.url}
                alt={activeItem.alt}
                width={activeItem.width}
                height={activeItem.height}
                className="max-h-[68dvh] w-auto object-contain"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 border-t border-[#2c2b29]">
              <p className="text-sm text-[#d4d2cc] leading-relaxed">
                {activeItem.caption || activeItem.alt}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label={locale === "en" ? "Previous image" : "Foto sebelumnya"}
                  className="min-w-[44px] min-h-[44px] px-4 border border-[#4a4844] text-sm font-semibold text-canvas hover:border-canvas rounded-[var(--radius-public)]"
                >
                  &larr; {locale === "en" ? "Prev" : "Sebelumnya"}
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label={locale === "en" ? "Next image" : "Foto berikutnya"}
                  className="min-w-[44px] min-h-[44px] px-4 border border-[#4a4844] text-sm font-semibold text-canvas hover:border-canvas rounded-[var(--radius-public)]"
                >
                  {locale === "en" ? "Next" : "Berikutnya"} &rarr;
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
