import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getPublishedProjectBySlug } from "@/modules/content/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const data = await getPublishedProjectBySlug(slug, locale);
  if (!data) return { title: "Project Not Found" };

  return {
    title: data.project.title,
    description: data.project.subtitle,
    alternates: {
      canonical: `/${locale}/works/${slug}`,
      languages: {
        id: `/id/works/${slug}`,
        en: `/en/works/${slug}`,
      },
    },
  };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const data = await getPublishedProjectBySlug(slug, locale);
  if (!data) notFound();

  const { project, nextProject, documentation } = data;

  return (
    <div>
      {/* Hero */}
      <section className="bg-ink text-canvas border-b border-[#2c2b29]">
        <div className="section-container py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-8 text-xs text-[#b8b5ae]">
            <Link href={localizedHref(locale, "/works")} className="hover:text-canvas">
              &larr; {messages.common.backToWorks}
            </Link>
          </nav>

          <div className="max-w-4xl space-y-5">
            <p className="editorial-eyebrow text-brand">
              {project.category.name} / {project.year}
            </p>
            <h1 className="editorial-display-lg text-canvas">{project.title}</h1>
            <p className="text-lg md:text-xl text-[#d4d2cc] leading-relaxed">
              {project.subtitle}
            </p>
          </div>

          {/* Project Metadata Bar */}
          <dl className="mt-10 pt-8 border-t border-[#2c2b29] grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#b8b5ae] mb-1">
                {locale === "en" ? "Client" : "Klien"}
              </dt>
              <dd className="font-semibold text-canvas">{project.clientDisplayName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#b8b5ae] mb-1">
                {locale === "en" ? "Year" : "Tahun"}
              </dt>
              <dd className="font-semibold text-canvas tabular-nums">{project.year}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#b8b5ae] mb-1">
                {locale === "en" ? "Location" : "Lokasi"}
              </dt>
              <dd className="font-semibold text-canvas">{project.location}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#b8b5ae] mb-1">
                {locale === "en" ? "Category" : "Kategori"}
              </dt>
              <dd className="font-semibold text-canvas">{project.category.name}</dd>
            </div>
          </dl>

          <figure className="mt-10">
            <div className="overflow-hidden bg-[#201f1d] aspect-[16/9] rounded-[var(--radius-public)]">
              <img
                src={project.cover.url}
                alt={project.cover.alt}
                width={project.cover.width}
                height={project.cover.height}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>
            {!project.isVerified && project.verificationNote && (
              <figcaption className="mt-3 text-xs text-[#b8b5ae] border-l-2 border-brand pl-3">
                {project.verificationNote}
              </figcaption>
            )}
          </figure>
        </div>
      </section>

      {/* Case Study Narrative: Overview, Challenge, Approach, Execution */}
      <section className="section-spacing bg-canvas border-b border-border">
        <div className="section-container space-y-14">
          {[
            {
              label: locale === "en" ? "01 / OVERVIEW" : "01 / RINGKASAN KONSEP",
              text: project.overview,
            },
            {
              label: locale === "en" ? "02 / THE CHALLENGE" : "02 / TANTANGAN PRODUKSI",
              text: project.challenge,
            },
            {
              label: locale === "en" ? "03 / OUR APPROACH" : "03 / STRATEGI & SOLUSI",
              text: project.approach,
            },
            {
              label: locale === "en" ? "04 / EXECUTION" : "04 / EKSEKUSI LAPANGAN",
              text: project.execution,
            },
          ].map((block) => (
            <div
              key={block.label}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-8 border-t border-border first:border-t-0 first:pt-0"
            >
              <h2 className="lg:col-span-4 editorial-eyebrow text-muted pt-1.5">
                {block.label}
              </h2>
              <p className="lg:col-span-8 text-base md:text-lg text-ink leading-relaxed max-w-3xl">
                {block.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Project Impact & Technical Specifications */}
      <section className="section-spacing bg-surface border-b border-border">
        <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "PROJECT IMPACT" : "CAPAIAN PROYEK"}
            </p>
            <dl className="divide-y divide-border border-t border-b border-border">
              {project.impact.map((row) => (
                <div key={row.label} className="py-5 space-y-1">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {row.label}
                  </dt>
                  <dd className="font-display text-xl font-semibold text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "TECHNICAL SPECIFICATIONS" : "SPESIFIKASI TEKNIS"}
            </p>
            <div className="grid grid-cols-1 gap-4">
              {project.technicalSpecs.map((spec) => (
                <div
                  key={spec.label}
                  className="bg-canvas border border-border p-6 space-y-1.5 rounded-[var(--radius-public)]"
                >
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {spec.label}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{spec.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Documentation Grid */}
      {documentation.length > 0 && (
        <section className="section-spacing bg-canvas border-b border-border">
          <div className="section-container space-y-8">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "DOCUMENTATION" : "DOKUMENTASI PROYEK"}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {documentation.map((img) => (
                <figure key={img.id} className="space-y-2">
                  <div className="overflow-hidden bg-ink aspect-[4/3] rounded-[var(--radius-public)]">
                    <img
                      src={img.url}
                      alt={img.alt}
                      width={img.width}
                      height={img.height}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {img.caption && (
                    <figcaption className="text-xs text-muted">{img.caption}</figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Next Project + Consultation CTA */}
      <section className="bg-ink text-canvas py-16 md:py-24">
        <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="editorial-eyebrow text-[#b8b5ae]">
              {locale === "en" ? "SIMILAR PRODUCTION" : "PROYEK SERUPA"}
            </p>
            <h2 className="editorial-h2 text-canvas">
              {locale === "en"
                ? "Need a similar event architecture?"
                : "Merencanakan acara dengan skala serupa?"}
            </h2>
            <Link
              href={localizedHref(locale, `/contact?event=${encodeURIComponent(project.category.name)}`)}
              className="inline-flex items-center justify-center min-h-[48px] px-6 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)]"
            >
              {messages.nav.startProject}
            </Link>
          </div>

          {nextProject && (
            <div className="lg:col-span-6 lg:border-l lg:border-[#2c2b29] lg:pl-10 space-y-3">
              <p className="editorial-eyebrow text-[#b8b5ae]">
                {messages.common.nextProject}
              </p>
              <Link
                href={localizedHref(locale, `/works/${nextProject.slug}`)}
                className="block font-display text-2xl md:text-3xl font-semibold text-canvas hover:text-brand transition-colors"
              >
                {nextProject.title} &rarr;
              </Link>
              <p className="text-sm text-[#b8b5ae]">
                {nextProject.category.name} / {nextProject.year}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
