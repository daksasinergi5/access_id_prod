import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { formatBytes } from "@/lib/format";
import { getActiveCompanyProfile } from "@/modules/content/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  return {
    title: "Company Profile (PDF)",
    description:
      locale === "en"
        ? "Preview and download the official Access Indonesia Company Profile PDF without registration gates."
        : "Pratinjau dan unduh dokumen PDF Company Profile Access Indonesia secara langsung tanpa formulir penghalang.",
    alternates: {
      canonical: `/${locale}/company-profile`,
      languages: { id: "/id/company-profile", en: "/en/company-profile" },
    },
  };
}

export default async function CompanyProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const { active, history } = await getActiveCompanyProfile();

  return (
    <div>
      <section className="bg-canvas border-b border-border pt-14 pb-12 md:pt-20 md:pb-16">
        <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="editorial-eyebrow text-muted">
              {locale === "en" ? "CORPORATE DOCUMENTATION" : "DOKUMEN PERUSAHAAN"}
            </p>
            <h1 className="editorial-display-lg text-ink">Company Profile</h1>
            <p className="text-base md:text-lg text-muted max-w-2xl leading-relaxed">
              {locale === "en"
                ? "Direct PDF access for procurement teams, corporate stakeholders, and international partners. No email submission required."
                : "Akses langsung format PDF untuk tim procurement, manajemen korporasi, dan mitra internasional tanpa kewajiban mengisi email."}
            </p>
          </div>
          {active && (
            <div className="lg:col-span-4 lg:text-right">
              <a
                href={`/api/documents/${active.id}/download`}
                className="inline-flex items-center justify-center min-h-[50px] px-7 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)]"
              >
                {messages.common.downloadProfile}
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="section-spacing bg-surface">
        <div className="section-container">
          {!active ? (
            <div className="border border-border bg-canvas p-10 text-center space-y-3">
              <p className="font-semibold text-ink">
                {locale === "en"
                  ? "No active Company Profile PDF is currently published."
                  : "Belum ada dokumen PDF Company Profile aktif yang dipublikasikan."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Document Metadata */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-canvas border border-border p-6 space-y-4 rounded-[var(--radius-public)]">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    {locale === "en" ? active.titleEn : active.titleId}
                  </h2>
                  <p className="text-sm text-muted leading-relaxed">
                    {locale === "en" ? active.descriptionEn : active.descriptionId}
                  </p>
                  <dl className="divide-y divide-border border-t border-border text-sm">
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-muted">{locale === "en" ? "Version" : "Versi"}</dt>
                      <dd className="font-semibold text-ink">v{active.version}</dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-muted">{locale === "en" ? "Language" : "Bahasa"}</dt>
                      <dd className="font-semibold text-ink uppercase">{active.language}</dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-muted">{locale === "en" ? "File size" : "Ukuran file"}</dt>
                      <dd className="font-semibold text-ink tabular-nums">
                        {formatBytes(active.fileSizeBytes)}
                      </dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-muted">{locale === "en" ? "Pages" : "Halaman"}</dt>
                      <dd className="font-semibold text-ink tabular-nums">{active.pageCount}</dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-muted">{locale === "en" ? "Updated" : "Diperbarui"}</dt>
                      <dd className="font-semibold text-ink tabular-nums">
                        {new Date(active.publishedAt).toLocaleDateString(
                          locale === "en" ? "en-GB" : "id-ID",
                          { year: "numeric", month: "short", day: "numeric" },
                        )}
                      </dd>
                    </div>
                  </dl>

                  <a
                    href={`/api/documents/${active.id}/download`}
                    className="w-full inline-flex items-center justify-center min-h-[48px] px-5 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)]"
                  >
                    {messages.common.downloadProfile}
                  </a>
                </div>

                {history.length > 1 && (
                  <div className="border border-border p-6 space-y-3 rounded-[var(--radius-public)]">
                    <h3 className="editorial-eyebrow text-muted">
                      {locale === "en" ? "Version History" : "Riwayat Versi"}
                    </h3>
                    <ul className="divide-y divide-border text-sm">
                      {history.map((doc) => (
                        <li key={doc.id} className="py-2.5 flex items-center justify-between gap-3">
                          <span>
                            v{doc.version} ({doc.language.toUpperCase()})
                          </span>
                          <a
                            href={`/api/documents/${doc.id}/download`}
                            className="text-brand font-semibold hover:underline"
                          >
                            PDF
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-2">
                  <Link
                    href={localizedHref(locale, "/contact")}
                    className="text-sm font-semibold text-ink underline underline-offset-4 hover:text-brand"
                  >
                    {locale === "en"
                      ? "Need custom tender documents? Submit an inquiry"
                      : "Membutuhkan kelengkapan dokumen tender? Hubungi kami"}
                  </Link>
                </div>
              </div>

              {/* Live PDF Preview Frame */}
              <div className="lg:col-span-8 space-y-3">
                <div className="border border-border bg-canvas overflow-hidden aspect-[4/5] md:aspect-[4/4.6] rounded-[var(--radius-public)]">
                  <iframe
                    src={`${active.fileUrl}#view=FitH`}
                    title={locale === "en" ? active.titleEn : active.titleId}
                    className="w-full h-full border-0"
                  />
                </div>
                <p className="text-xs text-muted">
                  {locale === "en"
                    ? "If your browser blocks inline PDF preview, use the download button to open the PDF file directly."
                    : "Jika peramban Anda tidak menampilkan pratinjau PDF secara langsung, gunakan tombol unduh untuk membuka file PDF."}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
