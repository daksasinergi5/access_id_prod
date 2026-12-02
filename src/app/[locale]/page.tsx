import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  HiOutlineArrowDownTray,
  HiOutlineCpuChip,
  HiOutlineLightBulb,
  HiOutlineUsers,
} from "react-icons/hi2";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { formatBytes } from "@/lib/format";
import {
  getActiveCompanyProfile,
  getPublishedClientsAndTestimonials,
  getPublishedGallery,
  getPublishedPageSections,
  getPublishedProjects,
  getPublishedServices,
  getSeoForRoute,
} from "@/modules/content/queries";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { FaqAccordion, type FaqItem } from "@/components/public/FaqAccordion";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const seo = await getSeoForRoute("home", locale);
  return {
    title: seo?.title || "Access Indonesia",
    description: seo?.description,
    alternates: {
      canonical: seo?.canonicalUrl || `/${locale}`,
      languages: { id: "/id", en: "/en" },
    },
    openGraph: seo?.ogImageUrl
      ? { title: seo.title, description: seo.description, images: [seo.ogImageUrl] }
      : undefined,
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const [sections, servicesList, featuredProjects, clientData, profileData, galleryData] =
    await Promise.all([
      getPublishedPageSections("home"),
      getPublishedServices(locale),
      getPublishedProjects(locale, { featuredOnly: true }),
      getPublishedClientsAndTestimonials(locale),
      getActiveCompanyProfile(),
      getPublishedGallery(locale),
    ]);

  const galleryPreview = galleryData.items.slice(0, 4);

  return (
    <div>
      {sections.map((section) => {
        const locData = (section.data[locale] || section.data.id || {}) as Record<
          string,
          unknown
        >;

        // 1. CINEMATIC HERO SECTION
        if (section.sectionType === "hero") {
          const mediaUrl = (section.data.mediaUrl as string) || "/media/dev/hero-stage.jpg";
          return (
            <section
              key={section.id}
              className="bg-ink text-canvas border-b border-[#2c2b29]"
            >
              <div className="section-container pt-12 pb-16 md:pt-20 md:pb-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
                  <div className="lg:col-span-8 space-y-6">
                    <p className="editorial-eyebrow text-[#b8b5ae]">
                      {(locData.eyebrow as string) || messages.brand.tagline}
                    </p>
                    <h1 className="editorial-display-xl text-canvas max-w-[14ch]">
                      {(locData.headline as string) || "Bringing ideas to life."}
                    </h1>
                  </div>
                  <div className="lg:col-span-4 space-y-6">
                    <p className="text-base md:text-lg text-[#d4d2cc] leading-relaxed">
                      {(locData.subheadline as string) || ""}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={localizedHref(
                          locale,
                          (locData.primaryCtaHref as string) || "/contact",
                        )}
                        className="inline-flex items-center justify-center min-h-[48px] px-6 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors duration-200 rounded-[var(--radius-public)]"
                      >
                        {(locData.primaryCtaLabel as string) || messages.nav.startProject}
                      </Link>
                      <Link
                        href={localizedHref(
                          locale,
                          (locData.secondaryCtaHref as string) || "/works",
                        )}
                        className="inline-flex items-center justify-center min-h-[48px] px-6 border border-[#4a4844] text-canvas text-sm font-semibold hover:border-canvas transition-colors duration-200 rounded-[var(--radius-public)]"
                      >
                        {(locData.secondaryCtaLabel as string) || messages.common.viewAllWorks}
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Full-bleed architectural hero image (LCP candidate: fetchPriority high, never lazy) */}
                <figure className="mt-12 md:mt-16">
                  <div className="relative overflow-hidden bg-[#201f1d] aspect-[16/9] md:aspect-[21/9] rounded-[var(--radius-public)]">
                    <img
                      src={mediaUrl}
                      alt={
                        locale === "en"
                          ? "Access Indonesia large-scale arena stage and lighting production"
                          : "Produksi panggung arena dan tata cahaya berskala besar Access Indonesia"
                      }
                      width={1600}
                      height={900}
                      fetchPriority="high"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b8b5ae]">
                    <span>{messages.common.devAssetNote}</span>
                    <span>Surabaya / Jakarta, Indonesia</span>
                  </figcaption>
                </figure>
              </div>
            </section>
          );
        }

        // 2. COMPANY INTRODUCTION
        if (section.sectionType === "company_intro") {
          const pillars = (locData.pillars as { title: string; detail: string }[]) || [];
          return (
            <section
              key={section.id}
              className="section-spacing bg-canvas border-b border-border"
            >
              <div className="section-container">
                <EditorialReveal>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
                    <div className="lg:col-span-4 space-y-3">
                      <p className="editorial-eyebrow text-muted">
                        {(locData.eyebrow as string) || "01 / WHO WE ARE"}
                      </p>
                      <h2 className="editorial-h2 text-ink">
                        {(locData.heading as string) || ""}
                      </h2>
                    </div>

                    <div className="lg:col-span-8 space-y-10">
                      <p className="text-lg md:text-2xl text-ink leading-relaxed font-normal max-w-3xl">
                        {(locData.body as string) || ""}
                      </p>

                      {pillars.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-border">
                          {pillars.map((pillar) => {
                            const key = pillar.title.toLowerCase();
                            const PillarIcon = key.includes("people")
                              ? HiOutlineUsers
                              : key.includes("idea")
                                ? HiOutlineLightBulb
                                : HiOutlineCpuChip;
                            return (
                              <div key={pillar.title} className="space-y-2.5">
                                <div className="flex items-center gap-2.5">
                                  <PillarIcon
                                    aria-hidden="true"
                                    className="w-5 h-5 text-brand-navy shrink-0"
                                  />
                                  <h3 className="font-display text-xl font-semibold text-ink">
                                    {pillar.title}
                                  </h3>
                                </div>
                                <p className="text-sm text-muted leading-relaxed">
                                  {pillar.detail}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                        <Link
                          href={localizedHref(locale, "/about")}
                          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-ink border-b-2 border-ink hover:text-brand hover:border-brand transition-colors"
                        >
                          {locale === "en" ? "Read company overview" : "Pelajari profil perusahaan"}
                        </Link>
                        {typeof locData.metricsNote === "string" && (
                          <p className="text-xs text-muted max-w-md">{locData.metricsNote}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </EditorialReveal>
              </div>
            </section>
          );
        }

        // 3. SERVICES SHOWCASE (Editorial List Rows, NOT icon cards)
        if (section.sectionType === "services_showcase") {
          return (
            <section
              key={section.id}
              className="section-spacing bg-surface border-b border-border"
            >
              <div className="section-container">
                <EditorialReveal>
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-border">
                    <div className="space-y-3 max-w-2xl">
                      <p className="editorial-eyebrow text-muted">
                        {(locData.eyebrow as string) || "02 / SERVICES"}
                      </p>
                      <h2 className="editorial-h2 text-ink">
                        {(locData.heading as string) || ""}
                      </h2>
                    </div>
                    <Link
                      href={localizedHref(locale, "/services")}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)] self-start md:self-auto"
                    >
                      {messages.common.viewAllServices}
                    </Link>
                  </div>

                  <ol className="divide-y divide-border">
                    {servicesList.map((svc, idx) => (
                      <li key={svc.id}>
                        <Link
                          href={localizedHref(locale, `/services/${svc.slug}`)}
                          className="group grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 py-7 md:py-9 items-center hover:bg-canvas/70 transition-colors px-2 -mx-2 rounded-[var(--radius-public)]"
                        >
                          <span className="md:col-span-1 text-sm font-semibold tabular-nums text-muted group-hover:text-brand transition-colors">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="md:col-span-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                              {svc.eyebrow}
                            </p>
                            <h3 className="font-display text-2xl md:text-3xl font-semibold text-ink group-hover:text-brand transition-colors">
                              {svc.title}
                            </h3>
                          </div>
                          <p className="md:col-span-5 text-sm md:text-base text-muted leading-relaxed">
                            {svc.tagline}
                          </p>
                          <span className="md:col-span-2 md:text-right text-sm font-semibold text-ink group-hover:text-brand transition-colors">
                            {messages.common.exploreService} &rarr;
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </EditorialReveal>
              </div>
            </section>
          );
        }

        // 4. SELECTED WORKS (Asymmetric Editorial Showcase)
        if (section.sectionType === "selected_works") {
          const [leadProject, ...secondaryProjects] = featuredProjects;
          return (
            <section
              key={section.id}
              className="section-spacing bg-canvas border-b border-border"
            >
              <div className="section-container">
                <EditorialReveal>
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                    <div className="space-y-3 max-w-2xl">
                      <p className="editorial-eyebrow text-muted">
                        {(locData.eyebrow as string) || "03 / SELECTED WORKS"}
                      </p>
                      <h2 className="editorial-h2 text-ink">
                        {(locData.heading as string) || ""}
                      </h2>
                      {typeof locData.intro === "string" && (
                        <p className="text-sm text-muted">{locData.intro}</p>
                      )}
                    </div>
                    <Link
                      href={localizedHref(locale, "/works")}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)] self-start md:self-auto"
                    >
                      {messages.common.viewAllWorks}
                    </Link>
                  </div>

                  {leadProject ? (
                    <div className="space-y-12">
                      {/* Lead Feature Study */}
                      <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-12 border-b border-border">
                        <Link
                          href={localizedHref(locale, `/works/${leadProject.slug}`)}
                          className="lg:col-span-7 group block overflow-hidden bg-ink aspect-[16/10] rounded-[var(--radius-public)]"
                        >
                          <img
                            src={leadProject.cover.url}
                            alt={leadProject.cover.alt}
                            width={leadProject.cover.width}
                            height={leadProject.cover.height}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </Link>
                        <div className="lg:col-span-5 space-y-4">
                          <p className="editorial-eyebrow text-muted">
                            {leadProject.category.name} / {leadProject.year} / {leadProject.location}
                          </p>
                          <h3 className="editorial-h2 text-ink">
                            <Link
                              href={localizedHref(locale, `/works/${leadProject.slug}`)}
                              className="hover:text-brand transition-colors"
                            >
                              {leadProject.title}
                            </Link>
                          </h3>
                          <p className="text-base text-muted leading-relaxed">
                            {leadProject.overview}
                          </p>
                          <Link
                            href={localizedHref(locale, `/works/${leadProject.slug}`)}
                            className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-ink border-b-2 border-ink hover:text-brand hover:border-brand transition-colors"
                          >
                            {messages.common.exploreWork}
                          </Link>
                        </div>
                      </article>

                      {/* Secondary Studies */}
                      {secondaryProjects.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          {secondaryProjects.slice(0, 2).map((proj) => (
                            <article key={proj.id} className="group space-y-4">
                              <Link
                                href={localizedHref(locale, `/works/${proj.slug}`)}
                                className="block overflow-hidden bg-ink aspect-[4/3] rounded-[var(--radius-public)]"
                              >
                                <img
                                  src={proj.cover.url}
                                  alt={proj.cover.alt}
                                  width={proj.cover.width}
                                  height={proj.cover.height}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                />
                              </Link>
                              <div className="space-y-2">
                                <p className="editorial-eyebrow text-muted">
                                  {proj.category.name} / {proj.year} / {proj.location}
                                </p>
                                <h3 className="editorial-h3 text-ink">
                                  <Link
                                    href={localizedHref(locale, `/works/${proj.slug}`)}
                                    className="hover:text-brand transition-colors"
                                  >
                                    {proj.title}
                                  </Link>
                                </h3>
                                <p className="text-sm text-muted leading-relaxed">
                                  {proj.subtitle}
                                </p>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted py-12 border border-border px-6 bg-surface">
                      {messages.common.noResults}
                    </p>
                  )}
                </EditorialReveal>
              </div>
            </section>
          );
        }

        // 5. TRUSTED SECTORS & CLIENTS
        if (section.sectionType === "trusted_clients") {
          return (
            <section
              key={section.id}
              className="section-spacing bg-surface border-b border-border"
            >
              <div className="section-container">
                <EditorialReveal>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                    <div className="lg:col-span-5 space-y-4">
                      <p className="editorial-eyebrow text-muted">
                        {(locData.eyebrow as string) || "04 / PARTNERS"}
                      </p>
                      <h2 className="editorial-h2 text-ink">
                        {(locData.heading as string) || ""}
                      </h2>
                      <p className="text-sm text-muted leading-relaxed">
                        {(locData.intro as string) || ""}
                      </p>
                      <Link
                        href={localizedHref(locale, "/clients")}
                        className="inline-flex items-center min-h-[44px] text-sm font-semibold text-ink border-b-2 border-ink hover:text-brand hover:border-brand transition-colors"
                      >
                        {locale === "en" ? "View client sectors" : "Lihat sektor klien"}
                      </Link>
                    </div>

                    <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 border-t border-l border-border">
                      {clientData.clients.map((client) => (
                        <div
                          key={client.id}
                          className="group p-5 md:p-6 border-r border-b border-border bg-surface hover:bg-canvas/40 transition-colors flex flex-col items-center justify-between text-center gap-4 min-h-[160px]"
                        >
                          <div className="h-16 w-full flex items-center justify-center">
                            {client.logoUrl ? (
                              <img
                                src={client.logoUrl}
                                alt={client.name}
                                width={160}
                                height={64}
                                loading="lazy"
                                className="max-h-14 w-auto max-w-[130px] object-contain grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-300"
                              />
                            ) : (
                              <span className="font-display text-base font-semibold text-ink">
                                {client.name}
                              </span>
                            )}
                          </div>
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-ink leading-snug">
                              {client.name}
                            </p>
                            <p className="text-[11px] text-muted">{client.industry}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </EditorialReveal>
              </div>
            </section>
          );
        }

        // 6. COMPANY PROFILE DIRECT PDF DOWNLOAD BAND
        if (section.sectionType === "company_profile" && profileData.active) {
          const doc = profileData.active;
          return (
            <section
              key={section.id}
              className="py-16 md:py-24 bg-canvas-alt border-b border-border"
            >
              <div className="section-container">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-3">
                    <p className="editorial-eyebrow text-muted">
                      {(locData.eyebrow as string) || "05 / COMPANY PROFILE"}
                    </p>
                    <h2 className="editorial-h2 text-ink">
                      {(locData.heading as string) || ""}
                    </h2>
                    <p className="text-base text-muted max-w-2xl leading-relaxed">
                      {(locData.body as string) || ""}
                    </p>
                  </div>
                  <div className="lg:col-span-5 bg-surface border border-border p-6 md:p-8 space-y-5 rounded-[var(--radius-public)]">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted border-b border-border pb-3">
                      <span>PDF v{doc.version}</span>
                      <span>
                        {doc.pageCount} {locale === "en" ? "pages" : "halaman"} /{" "}
                        {formatBytes(doc.fileSizeBytes)}
                      </span>
                    </div>
                    <p className="font-display text-xl font-semibold text-ink">
                      {locale === "en" ? doc.titleEn : doc.titleId}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={`/api/documents/${doc.id}/download`}
                        className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)]"
                      >
                        <HiOutlineArrowDownTray aria-hidden="true" className="w-4 h-4 shrink-0" />
                        <span>{messages.common.downloadProfile}</span>
                      </a>
                      <Link
                        href={localizedHref(locale, "/company-profile")}
                        className="inline-flex items-center justify-center min-h-[46px] px-5 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)]"
                      >
                        {locale === "en" ? "Document details" : "Lihat pratinjau"}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        // 7. GALLERY PREVIEW STRIP
        if (section.sectionType === "gallery_preview" && galleryPreview.length > 0) {
          return (
            <section
              key={section.id}
              className="section-spacing bg-canvas border-b border-border"
            >
              <div className="section-container">
                <EditorialReveal>
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div className="space-y-3 max-w-2xl">
                      <p className="editorial-eyebrow text-muted">
                        {(locData.eyebrow as string) || "06 / GALLERY"}
                      </p>
                      <h2 className="editorial-h2 text-ink">
                        {(locData.heading as string) || ""}
                      </h2>
                    </div>
                    <Link
                      href={localizedHref(locale, "/gallery")}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)] self-start md:self-auto"
                    >
                      {locale === "en" ? "Open full gallery" : "Buka galeri lengkap"}
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {galleryPreview.map((item) => (
                      <Link
                        key={item.id}
                        href={localizedHref(locale, `/gallery?album=${item.albumSlug}`)}
                        className="group block space-y-3"
                      >
                        <div className="overflow-hidden bg-ink aspect-[4/3] rounded-[var(--radius-public)]">
                          <img
                            src={item.url}
                            alt={item.alt}
                            width={item.width}
                            height={item.height}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </div>
                        <div>
                          <p className="text-xs text-muted">
                            {item.albumName} / {item.year}
                          </p>
                          <p className="text-sm font-semibold text-ink group-hover:text-brand transition-colors">
                            {item.title}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </EditorialReveal>
              </div>
            </section>
          );
        }

        // 8. FAQ SECTION (CMS-DRIVEN)
        if (section.sectionType === "faq") {
          const faqItems = (locData.items as FaqItem[] | undefined) || [];
          return (
            <FaqAccordion
              key={section.id}
              locale={locale}
              eyebrow={(locData.eyebrow as string) || "07 / FAQ"}
              heading={(locData.heading as string) || "Frequently Asked Questions"}
              intro={locData.intro as string | undefined}
              items={faqItems}
              surface="surface"
            />
          );
        }

        // 9. CINEMATIC DARK CONTACT CTA
        if (section.sectionType === "contact_cta") {
          return (
            <section
              key={section.id}
              className="section-spacing bg-ink text-canvas"
            >
              <div className="section-container">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
                  <div className="lg:col-span-8 space-y-5">
                    <p className="editorial-eyebrow text-[#b8b5ae]">
                      {(locData.eyebrow as string) || "07 / CONTACT"}
                    </p>
                    <h2 className="editorial-display-lg text-canvas max-w-[16ch]">
                      {(locData.heading as string) || ""}
                    </h2>
                    <p className="text-base md:text-lg text-[#d4d2cc] max-w-2xl leading-relaxed">
                      {(locData.body as string) || ""}
                    </p>
                  </div>
                  <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
                    <Link
                      href={localizedHref(
                        locale,
                        (locData.ctaHref as string) || "/contact",
                      )}
                      className="inline-flex items-center justify-center min-h-[52px] px-7 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)] w-full sm:w-auto"
                    >
                      {(locData.ctaLabel as string) || messages.nav.startProject}
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
