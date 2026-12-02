import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getPublishedServices, getSeoForRoute } from "@/modules/content/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const seo = await getSeoForRoute("services", locale);
  return {
    title: seo?.title || (locale === "en" ? "Services" : "Layanan"),
    description: seo?.description,
    alternates: {
      canonical: `/${locale}/services`,
      languages: { id: "/id/services", en: "/en/services" },
    },
  };
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const servicesList = await getPublishedServices(locale);

  return (
    <div>
      <section className="bg-canvas border-b border-border pt-14 pb-12 md:pt-20 md:pb-16">
        <div className="section-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <p className="editorial-eyebrow text-muted">
                {locale === "en"
                  ? `OUR CAPABILITIES / 01 TO ${String(servicesList.length).padStart(2, "0")}`
                  : `KAPABILITAS KAMI / 01 SAMPAI ${String(servicesList.length).padStart(2, "0")}`}
              </p>
              <h1 className="editorial-display-lg text-ink">
                {locale === "en"
                  ? "Seven disciplines built to operate as one."
                  : "Tujuh layanan yang dirancang bekerja selaras."}
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-base text-muted leading-relaxed">
                {locale === "en"
                  ? "Select any practice area below to inspect scope of work, technical capabilities, production stages, and related case studies."
                  : "Pilih salah satu layanan di bawah untuk melihat cakupan pekerjaan, kapabilitas teknis, tahapan produksi, dan studi kasus terkait."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Service Rows with Large Photography (PRD Section 5.3) */}
      <section className="bg-surface">
        <div className="section-container divide-y divide-border">
          {servicesList.map((service, idx) => (
            <article
              key={service.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 py-14 md:py-20 items-center"
            >
              <div
                className={`lg:col-span-6 ${idx % 2 === 1 ? "lg:order-2" : ""}`}
              >
                <Link
                  href={localizedHref(locale, `/services/${service.slug}`)}
                  className="group block overflow-hidden bg-ink aspect-[4/3] rounded-[var(--radius-public)]"
                >
                  <img
                    src={service.cover.url}
                    alt={service.cover.alt}
                    width={service.cover.width}
                    height={service.cover.height}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    loading={idx === 0 ? undefined : "lazy"}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </Link>
              </div>

              <div
                className={`lg:col-span-6 space-y-5 ${idx % 2 === 1 ? "lg:order-1" : ""}`}
              >
                <p className="editorial-eyebrow text-muted">
                  {String(idx + 1).padStart(2, "0")} / {service.eyebrow}
                </p>
                <h2 className="editorial-h1 text-ink">
                  <Link
                    href={localizedHref(locale, `/services/${service.slug}`)}
                    className="hover:text-brand transition-colors"
                  >
                    {service.title}
                  </Link>
                </h2>
                <p className="text-lg text-ink font-medium">{service.tagline}</p>
                <p className="text-base text-muted leading-relaxed">{service.intro}</p>

                <ul className="space-y-2 pt-2 border-t border-border text-sm text-ink">
                  {service.scopeOfWork.slice(0, 3).map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="text-brand font-bold" aria-hidden="true">
                        /
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-3 pt-3">
                  <Link
                    href={localizedHref(locale, `/services/${service.slug}`)}
                    className="inline-flex items-center justify-center min-h-[46px] px-5 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)]"
                  >
                    {messages.common.exploreService}
                  </Link>
                  <Link
                    href={localizedHref(locale, `/contact?service=${service.slug}`)}
                    className="inline-flex items-center justify-center min-h-[46px] px-5 border border-border text-ink text-sm font-semibold hover:border-ink transition-colors rounded-[var(--radius-public)]"
                  >
                    {messages.common.consultService}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
