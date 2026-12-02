import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getPublishedGallery } from "@/modules/content/queries";
import { GalleryLightboxGrid } from "@/components/public/GalleryLightboxGrid";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  return {
    title: locale === "en" ? "Gallery" : "Galeri Dokumentasi",
    description:
      locale === "en"
        ? "Visual documentation of staging, conferences, concerts, technical FOH control, and brand pavilions."
        : "Dokumentasi fotografi panggung, konferensi, konser, ruang kendali teknis FOH, dan paviliun merek.",
    alternates: {
      canonical: `/${locale}/gallery`,
      languages: { id: "/id/gallery", en: "/en/gallery" },
    },
  };
}

export default async function GalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ album?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const sp = await searchParams;
  const { albums, items } = await getPublishedGallery(locale);

  return (
    <div>
      <section className="bg-canvas border-b border-border pt-14 pb-10 md:pt-20 md:pb-14">
        <div className="section-container space-y-4 max-w-3xl">
          <p className="editorial-eyebrow text-muted">
            {locale === "en" ? "VISUAL DOCUMENTATION" : "GALERI DOKUMENTASI"}
          </p>
          <h1 className="editorial-display-lg text-ink">
            {locale === "en" ? "Frames from the floor." : "Dokumentasi ruang dan panggung."}
          </h1>
          <p className="text-base text-muted leading-relaxed">
            {messages.common.devAssetNote}
          </p>
        </div>
      </section>

      <section className="section-spacing bg-surface">
        <div className="section-container">
          <GalleryLightboxGrid
            locale={locale}
            albums={albums}
            items={items}
            initialAlbum={sp.album || ""}
          />
        </div>
      </section>
    </div>
  );
}
