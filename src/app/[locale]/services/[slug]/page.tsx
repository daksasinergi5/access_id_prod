import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getPublishedServiceBySlug } from "@/modules/content/queries";
import { FaqAccordion } from "@/components/public/FaqAccordion";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const result = await getPublishedServiceBySlug(slug, locale);
  if (!result) return { title: "Service Not Found" };

  return {
    title: result.service.title,
    description: result.service.tagline,
    alternates: {
      canonical: `/${locale}/services/${slug}`,
      languages: {
        id: `/id/services/${slug}`,
        en: `/en/services/${slug}`,
      },
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const data = await getPublishedServiceBySlug(slug, locale);
  if (!data) notFound();

  const { service, relatedProjects } = data;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.intro,
    provider: {
      "@type": "Organization",
      name: "Access Indonesia",
      url: siteUrl,
    },
    areaServed: "ID",
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: messages.nav.home, item: `${siteUrl}/${locale}` },
      { "@type": "ListItem", position: 2, name: messages.nav.services, item: `${siteUrl}/${locale}/services` },
      { "@type": "ListItem", position: 3, name: service.title, item: `${siteUrl}/${locale}/services/${service.slug}` },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Hero */}
      <section className="bg-ink text-canvas border-b border-[#2c2b29]">
        <div className="section-container py-14 md:py-22">
          <nav aria-label="Breadcrumb" className="mb-8 text-xs text-[#b8b5ae]">
            <Link href={localizedHref(locale, "/services")} className="hover:text-canvas">
              &larr; {messages.common.backToServices}
            </Link>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-7 space-y-4">
              <p className="editorial-eyebrow text-brand">{service.eyebrow}</p>
              <h1 className="editorial-display-lg text-canvas">{service.title}</h1>
              <p className="text-xl text-[#d4d2cc] leading-relaxed">{service.tagline}</p>
            </div>
            <div className="lg:col-span-5 space-y-5">
              <p className="text-base text-[#b8b5ae] leading-relaxed">{service.intro}</p>
              <Link
                href={localizedHref(locale, `/contact?service=${service.slug}`)}
                className="inline-flex items-center justify-center min-h-[48px] px-6 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)]"
              >
                {messages.common.consultService}
              </Link>
            </div>
          </div>

          <figure className="mt-12">
            <div className="overflow-hidden bg-[#201f1d] aspect-[16/9] md:aspect-[21/9] rounded-[var(--radius-public)]">
              <img
                src={service.cover.url}
                alt={service.cover.alt}
                width={service.cover.width}
                height={service.cover.height}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>
            {service.cover.isDevPlaceholder && (
              <figcaption className="mt-3 text-xs text-[#b8b5ae]">
                {messages.common.devAssetNote}
              </figcaption>
            )}
          </figure>
        </div>
      </section>

      {/* Scope of Work & Technical Capabilities */}
      <section className="section-spacing bg-canvas border-b border-border">
        <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-6">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "SCOPE OF WORK" : "CAKUPAN LAYANAN"}
            </p>
            <h2 className="editorial-h2 text-ink">
              {locale === "en" ? "What our team handles." : "Ruang lingkup pengerjaan."}
            </h2>
            <ul className="divide-y divide-border border-t border-b border-border">
              {service.scopeOfWork.map((item, i) => (
                <li key={item} className="py-4 flex gap-4 text-base text-ink">
                  <span className="text-xs font-semibold tabular-nums text-muted pt-1">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "TECHNICAL CAPABILITIES" : "KEUNGGULAN TEKNIS"}
            </p>
            <h2 className="editorial-h2 text-ink">
              {locale === "en" ? "Built for operational certainty." : "Standar keandalan lapangan."}
            </h2>
            <div className="space-y-5">
              {service.capabilities.map((cap) => (
                <div
                  key={cap.title}
                  className="bg-surface border border-border p-6 space-y-2 rounded-[var(--radius-public)]"
                >
                  <h3 className="font-display text-xl font-semibold text-ink">{cap.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{cap.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Production Process */}
      <section className="section-spacing bg-surface border-b border-border">
        <div className="section-container space-y-10">
          <div className="space-y-3 max-w-2xl">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "PRODUCTION PROCESS" : "TAHAPAN PENGERJAAN"}
            </p>
            <h2 className="editorial-h2 text-ink">
              {locale === "en" ? "From technical survey to live show call." : "Dari survei teknis hingga pengendalian acara."}
            </h2>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {service.productionProcess.map((step) => (
              <li
                key={step.phase}
                className="border-t-2 border-ink pt-5 space-y-2"
              >
                <p className="editorial-eyebrow text-brand">{step.phase}</p>
                <h3 className="font-display text-xl font-semibold text-ink">{step.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Related Case Studies */}
      {relatedProjects.length > 0 && (
        <section className="section-spacing bg-canvas border-b border-border">
          <div className="section-container space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="editorial-eyebrow text-muted">
                  {locale === "en" ? "RELATED PROJECTS" : "PROYEK TERKAIT"}
                </p>
                <h2 className="editorial-h2 text-ink">
                  {locale === "en" ? "Case studies using this capability." : "Studi kasus dengan layanan ini."}
                </h2>
              </div>
              <Link
                href={localizedHref(locale, "/works")}
                className="text-sm font-semibold text-ink underline underline-offset-4 hover:text-brand"
              >
                {messages.common.viewAllWorks}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {relatedProjects.map((proj) => (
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
                  <div className="space-y-1.5">
                    <p className="editorial-eyebrow text-muted">
                      {proj.category.name} / {proj.year}
                    </p>
                    <h3 className="editorial-h3 text-ink">
                      <Link
                        href={localizedHref(locale, `/works/${proj.slug}`)}
                        className="hover:text-brand transition-colors"
                      >
                        {proj.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-muted">{proj.subtitle}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Optional Service-Specific FAQ */}
      {service.faq.length > 0 && (
        <FaqAccordion
          locale={locale}
          eyebrow="FAQ"
          heading={
            locale === "en"
              ? "Common operational questions"
              : "Pertanyaan yang sering diajukan"
          }
          items={service.faq}
          showContactLink={false}
          surface="surface"
        />
      )}

      {/* Prefilled Service RFP CTA */}
      <section className="py-16 md:py-24 bg-ink text-canvas">
        <div className="section-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-2xl">
            <p className="editorial-eyebrow text-[#b8b5ae]">{service.title}</p>
            <h2 className="editorial-h2 text-canvas">
              {locale === "en"
                ? `Plan your ${service.title} production with our team.`
                : `Diskusikan kebutuhan ${service.title} Anda bersama tim kami.`}
            </h2>
          </div>
          <Link
            href={localizedHref(locale, `/contact?service=${service.slug}`)}
            className="inline-flex items-center justify-center min-h-[50px] px-7 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)] shrink-0"
          >
            {messages.common.consultService}
          </Link>
        </div>
      </section>
    </div>
  );
}
