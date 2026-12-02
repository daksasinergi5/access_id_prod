import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import {
  getProjectCategories,
  getPublishedProjects,
  getSeoForRoute,
} from "@/modules/content/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const seo = await getSeoForRoute("works", locale);
  return {
    title: seo?.title || (locale === "en" ? "Our Works" : "Portofolio"),
    description: seo?.description,
    alternates: {
      canonical: `/${locale}/works`,
      languages: { id: "/id/works", en: "/en/works" },
    },
  };
}

const PAGE_SIZE = 6;

export default async function WorksPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const sp = await searchParams;
  const activeCategory = sp.category || "";
  const currentPage = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);

  const [categories, allProjects] = await Promise.all([
    getProjectCategories(),
    getPublishedProjects(locale, { categorySlug: activeCategory || undefined }),
  ]);

  const totalPages = Math.max(1, Math.ceil(allProjects.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageProjects = allProjects.slice(start, start + PAGE_SIZE);

  return (
    <div>
      {/* Header & Shareable Category Filter */}
      <section className="bg-canvas border-b border-border pt-14 pb-10 md:pt-20 md:pb-12">
        <div className="section-container space-y-8">
          <div className="max-w-3xl space-y-4">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "OUR WORK / SELECTED PROJECTS" : "PORTOFOLIO / STUDI KASUS"}
            </p>
            <h1 className="editorial-display-lg text-ink">
              {locale === "en" ? "Experience speaks louder." : "Bukti eksekusi di setiap skala."}
            </h1>
            <p className="text-sm text-muted border-l-2 border-brand pl-3 py-1">
              {messages.common.draftVerificationBanner}
            </p>
          </div>

          <nav aria-label="Filter projects by category" className="flex flex-wrap gap-2">
            <Link
              href={localizedHref(locale, "/works")}
              aria-current={!activeCategory ? "page" : undefined}
              className={`inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold border transition-colors rounded-[var(--radius-public)] ${
                !activeCategory
                  ? "bg-ink text-canvas border-ink"
                  : "bg-surface text-ink border-border hover:border-ink"
              }`}
            >
              {messages.common.allCategories}
            </Link>
            {categories.map((cat) => {
              const selected = activeCategory === cat.slug;
              return (
                <Link
                  key={cat.id}
                  href={localizedHref(locale, `/works?category=${cat.slug}`)}
                  aria-current={selected ? "page" : undefined}
                  className={`inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold border transition-colors rounded-[var(--radius-public)] ${
                    selected
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface text-ink border-border hover:border-ink"
                  }`}
                >
                  {locale === "en" ? cat.nameEn : cat.nameId}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Portfolio Editorial Grid */}
      <section className="section-spacing bg-surface">
        <div className="section-container">
          {pageProjects.length === 0 ? (
            <div className="border border-border bg-canvas p-10 text-center space-y-4 rounded-[var(--radius-public)]">
              <p className="font-display text-2xl font-semibold text-ink">
                {messages.common.noResults}
              </p>
              <Link
                href={localizedHref(locale, "/works")}
                className="inline-flex items-center justify-center min-h-[44px] px-5 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)]"
              >
                {messages.common.resetFilter}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-14">
              {pageProjects.map((project, idx) => (
                <article
                  key={project.id}
                  className={`group space-y-4 ${
                    idx === 0 && !activeCategory && safePage === 1
                      ? "md:col-span-2 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-10 border-b border-border"
                      : ""
                  }`}
                >
                  <Link
                    href={localizedHref(locale, `/works/${project.slug}`)}
                    className={`block overflow-hidden bg-ink rounded-[var(--radius-public)] ${
                      idx === 0 && !activeCategory && safePage === 1
                        ? "lg:col-span-7 aspect-[16/10]"
                        : "aspect-[4/3]"
                    }`}
                  >
                    <img
                      src={project.cover.url}
                      alt={project.cover.alt}
                      width={project.cover.width}
                      height={project.cover.height}
                      fetchPriority={idx === 0 ? "high" : undefined}
                      loading={idx === 0 ? undefined : "lazy"}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div
                    className={`space-y-2.5 ${
                      idx === 0 && !activeCategory && safePage === 1 ? "lg:col-span-5" : ""
                    }`}
                  >
                    <p className="editorial-eyebrow text-muted">
                      {project.category.name} / {project.year} / {project.location}
                    </p>
                    <h2 className="editorial-h2 text-ink">
                      <Link
                        href={localizedHref(locale, `/works/${project.slug}`)}
                        className="hover:text-brand transition-colors"
                      >
                        {project.title}
                      </Link>
                    </h2>
                    <p className="text-base text-muted leading-relaxed">
                      {project.subtitle}
                    </p>
                    <Link
                      href={localizedHref(locale, `/works/${project.slug}`)}
                      className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-ink hover:text-brand transition-colors"
                    >
                      {messages.common.exploreWork} &rarr;
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Portfolio pagination"
              className="mt-14 pt-8 border-t border-border flex items-center justify-between"
            >
              <span className="text-sm text-muted">
                {locale === "en"
                  ? `Page ${safePage} of ${totalPages}`
                  : `Halaman ${safePage} dari ${totalPages}`}
              </span>
              <div className="flex gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                  const qs = new URLSearchParams();
                  if (activeCategory) qs.set("category", activeCategory);
                  qs.set("page", String(pageNum));
                  return (
                    <Link
                      key={pageNum}
                      href={localizedHref(locale, `/works?${qs.toString()}`)}
                      aria-current={pageNum === safePage ? "page" : undefined}
                      className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-sm font-semibold border rounded-[var(--radius-public)] ${
                        pageNum === safePage
                          ? "bg-ink text-canvas border-ink"
                          : "bg-surface text-ink border-border hover:border-ink"
                      }`}
                    >
                      {pageNum}
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
