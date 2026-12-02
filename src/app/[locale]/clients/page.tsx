import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { getPublishedClientsAndTestimonials } from "@/modules/content/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  return {
    title: locale === "en" ? "Clients & Partners" : "Klien & Mitra",
    description:
      locale === "en"
        ? "Sectors, institutional partners, and approved client collaborations served by Access Indonesia."
        : "Sektor industri, mitra institusi, dan kolaborasi klien yang dilayani oleh Access Indonesia.",
    alternates: {
      canonical: `/${locale}/clients`,
      languages: { id: "/id/clients", en: "/en/clients" },
    },
  };
}

export default async function ClientsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const { clients, testimonials } = await getPublishedClientsAndTestimonials(locale);

  return (
    <div>
      <section className="bg-canvas border-b border-border pt-14 pb-12 md:pt-20 md:pb-16">
        <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "CLIENTS & PARTNERS" : "KLIEN & MITRA"}
            </p>
            <h1 className="editorial-display-lg text-ink">
              {locale === "en"
                ? "Built for institutional trust across sectors."
                : "Dipercaya untuk standar kerja lintas sektor."}
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="text-base text-muted leading-relaxed">
              {locale === "en"
                ? "Client logos and written testimonials appear here only after formal brand-guideline and attribution approval in the CMS."
                : "Logo klien resmi dan testimoni tertulis hanya ditampilkan di halaman ini setelah mendapat persetujuan panduan merek dan atribusi di CMS."}
            </p>
          </div>
        </div>
      </section>

      <section className="section-spacing bg-surface border-b border-border">
        <div className="section-container">
          {clients.length === 0 ? (
            <div className="p-10 border border-border bg-canvas text-center">
              <p className="text-muted">
                {locale === "en"
                  ? "Client directory entries are currently being verified."
                  : "Daftar klien resmi sedang dalam proses verifikasi."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border">
              {clients.map((client) => (
                <div
                  key={client.id}
                  className="group p-8 border-r border-b border-border bg-surface hover:bg-canvas/50 transition-colors flex flex-col justify-between gap-6 min-h-[220px]"
                >
                  <div className="h-20 w-full flex items-center justify-start">
                    {client.logoUrl ? (
                      <img
                        src={client.logoUrl}
                        alt={client.name}
                        width={180}
                        height={80}
                        loading="lazy"
                        className="max-h-16 w-auto max-w-[170px] object-contain grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-300"
                      />
                    ) : (
                      <span className="font-display text-2xl font-bold text-ink">
                        {client.name}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 pt-4 border-t border-border/70">
                    <h2 className="font-display text-lg font-semibold text-ink">
                      {client.name}
                    </h2>
                    <p className="text-xs font-medium text-muted">{client.industry}</p>
                    {client.verificationNote && (
                      <p className="text-xs text-muted pt-1 leading-relaxed">
                        {client.verificationNote}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Only render Testimonials when verified & approved testimonials exist */}
      {testimonials.length > 0 && (
        <section className="section-spacing bg-canvas border-b border-border">
          <div className="section-container space-y-10">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "APPROVED TESTIMONIALS" : "TESTIMONI KLIEN TERVERIFIKASI"}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="bg-surface border border-border p-8 space-y-6 rounded-[var(--radius-public)]"
                >
                  <p className="text-lg text-ink leading-relaxed">{t.quote}</p>
                  <footer className="pt-4 border-t border-border">
                    <p className="font-semibold text-ink text-sm">{t.authorName}</p>
                    <p className="text-xs text-muted">{t.authorRole}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-16 md:py-20 bg-ink text-canvas">
        <div className="section-container flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="editorial-h2 text-canvas">
              {locale === "en"
                ? "Looking for a production partner in Indonesia?"
                : "Mencari mitra produksi acara di Indonesia?"}
            </h2>
            <p className="text-sm text-[#b8b5ae]">
              {locale === "en"
                ? "Download our Company Profile or start a consultation with our team."
                : "Unduh Company Profile kami atau mulai konsultasi bersama tim produksi."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={localizedHref(locale, "/company-profile")}
              className="inline-flex items-center justify-center min-h-[48px] px-5 border border-[#4a4844] text-canvas text-sm font-semibold hover:border-canvas rounded-[var(--radius-public)]"
            >
              {messages.nav.companyProfile}
            </Link>
            <Link
              href={localizedHref(locale, "/contact")}
              className="inline-flex items-center justify-center min-h-[48px] px-6 bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-public)]"
            >
              {messages.nav.startProject}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
