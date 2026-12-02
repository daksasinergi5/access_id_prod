import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  HiOutlineCpuChip,
  HiOutlineLightBulb,
  HiOutlineMapPin,
  HiOutlineUsers,
} from "react-icons/hi2";
import { isValidLocale, localizedHref, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import {
  getOffices,
  getPublishedPageSections,
  getSeoForRoute,
} from "@/modules/content/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const seo = await getSeoForRoute("about", locale);
  return {
    title: seo?.title || (locale === "en" ? "About Us" : "Tentang Kami"),
    description: seo?.description,
    alternates: {
      canonical: `/${locale}/about`,
      languages: { id: "/id/about", en: "/en/about" },
    },
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const [sections, offices] = await Promise.all([
    getPublishedPageSections("about"),
    getOffices(locale),
  ]);

  const heroSec = sections.find((s) => s.sectionKey === "about_hero");
  const milestoneSec = sections.find((s) => s.sectionKey === "about_milestones");
  const heroData = (heroSec?.data[locale] || heroSec?.data.id || {}) as Record<string, string>;
  const milestoneData = (milestoneSec?.data[locale] || milestoneSec?.data.id || {}) as {
    heading?: string;
    verificationNotice?: string;
    items?: { year: string; title: string; detail: string }[];
  };

  const pillars =
    locale === "en"
      ? [
          {
            title: "People",
            Icon: HiOutlineUsers,
            body: "Dedicated producers, show callers, technical directors, and safety coordinators operating on shared cue sheets.",
          },
          {
            title: "Ideas",
            Icon: HiOutlineLightBulb,
            body: "Creative direction grounded in institutional context, audience clarity, and physical spatial storytelling.",
          },
          {
            title: "Technology",
            Icon: HiOutlineCpuChip,
            body: "Integrated LED stage direction, timecoded lighting systems, and on-site digital delegate registration.",
          },
        ]
      : [
          {
            title: "People",
            Icon: HiOutlineUsers,
            body: "Produser, show caller, technical director, dan koordinator keselamatan lapangan yang bekerja pada satu dokumen cue terpadu.",
          },
          {
            title: "Ideas",
            Icon: HiOutlineLightBulb,
            body: "Arahan kreatif yang berpijak pada tujuan institusi, keterbacaan audiens, dan kekuatan desain ruang fisik.",
          },
          {
            title: "Technology",
            Icon: HiOutlineCpuChip,
            body: "Pengendalian layar LED panoramik, tata cahaya timecode, serta sistem registrasi peserta digital di lokasi.",
          },
        ];

  return (
    <div>
      {/* Editorial Hero */}
      <section className="bg-ink text-canvas border-b border-[#2c2b29]">
        <div className="section-container py-16 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-5">
              <p className="editorial-eyebrow text-[#b8b5ae]">
                {heroData.eyebrow || (locale === "en" ? "ABOUT ACCESS INDONESIA" : "TENTANG ACCESS INDONESIA")}
              </p>
              <h1 className="editorial-display-lg text-canvas">
                {heroData.headline || (locale === "en" ? "Built for national scale." : "Dibangun untuk produksi berskala besar.")}
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-base text-[#d4d2cc] leading-relaxed">{heroData.lead}</p>
            </div>
          </div>

          <figure className="mt-12">
            <div className="overflow-hidden aspect-[16/9] md:aspect-[21/9] bg-[#201f1d] rounded-[var(--radius-public)]">
              <img
                src={(heroSec?.data.mediaUrl as string) || "/media/dev/about-team.jpg"}
                alt={
                  locale === "en"
                    ? "Access Indonesia production crew coordinating technical rehearsal"
                    : "Tim produksi Access Indonesia saat gladi teknis di arena"
                }
                width={1500}
                height={1000}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="mt-3 text-xs text-[#b8b5ae]">
              {messages.common.devAssetNote}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Three Pillars: People, Ideas, Technology */}
      <section className="section-spacing bg-canvas border-b border-border">
        <div className="section-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <p className="editorial-eyebrow text-muted">
                {locale === "en" ? "OPERATING PILLARS" : "TIGA PILAR KERJA"}
              </p>
              <h2 className="editorial-h2 text-ink">People. Ideas. Technology.</h2>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-8">
              {pillars.map((p) => {
                const Icon = p.Icon;
                return (
                  <div key={p.title} className="pt-5 border-t-2 border-ink space-y-3">
                    <div className="flex items-center gap-3">
                      <Icon
                        aria-hidden="true"
                        className="w-6 h-6 text-brand-navy shrink-0"
                      />
                      <h3 className="font-display text-2xl font-semibold text-ink">
                        {p.title}
                      </h3>
                    </div>
                    <p className="text-sm text-muted leading-relaxed">{p.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* History & Milestones Timeline */}
      {milestoneData.items && milestoneData.items.length > 0 && (
        <section className="section-spacing bg-surface border-b border-border">
          <div className="section-container">
            <div className="max-w-2xl space-y-3 mb-12">
              <p className="editorial-eyebrow text-muted">
                {locale === "en" ? "TIMELINE" : "PERJALANAN PERUSAHAAN"}
              </p>
              <h2 className="editorial-h2 text-ink">{milestoneData.heading}</h2>
              {milestoneData.verificationNotice && (
                <p className="text-xs text-muted border-l-2 border-brand pl-3 py-1">
                  {milestoneData.verificationNotice}
                </p>
              )}
            </div>

            <ol className="divide-y divide-border border-t border-b border-border">
              {milestoneData.items.map((item) => (
                <li
                  key={item.year}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 py-8 items-baseline"
                >
                  <span className="md:col-span-2 font-display text-3xl font-bold text-brand tabular-nums">
                    {item.year}
                  </span>
                  <h3 className="md:col-span-4 font-display text-xl font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="md:col-span-6 text-base text-muted leading-relaxed">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Compliance & Operational Offices */}
      <section className="section-spacing bg-canvas border-b border-border">
        <div className="section-container space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <p className="editorial-eyebrow text-muted">
                {locale === "en" ? "LEGALITY & CREDENTIALS" : "LEGALITAS & SERTIFIKASI"}
              </p>
              <h2 className="editorial-h2 text-ink">
                {locale === "en" ? "Verified documentation policy." : "Kebijakan verifikasi kredensial."}
              </h2>
            </div>
            <div className="lg:col-span-8 bg-surface border border-border p-6 md:p-8 space-y-3 rounded-[var(--radius-public)]">
              <p className="text-base text-ink leading-relaxed">
                {locale === "en"
                  ? "Legal entity records, HSE (K3) certifications, and official industry awards are published on this section only after formal corporate documentation is verified in the CMS."
                  : "Dokumen legalitas perusahaan, sertifikasi keselamatan kerja (K3), dan daftar penghargaan resmi ditampilkan pada bagian ini setelah diverifikasi bersama manajemen melalui CMS."}
              </p>
              <p className="text-sm text-muted">
                {locale === "en"
                  ? "Procurement officers may request complete administrative tender documents directly via our RFP form."
                  : "Tim procurement instansi atau korporasi dapat meminta kelengkapan dokumen administrasi pengadaan langsung melalui formulir konsultasi."}
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-border">
            <p className="editorial-eyebrow text-muted mb-6">
              {locale === "en" ? "OPERATIONAL HUBS" : "KANTOR OPERASIONAL"}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {offices.map((office) => (
                <div
                  key={office.id}
                  className="bg-surface border border-border p-8 space-y-3 rounded-[var(--radius-public)]"
                >
                  <p className="editorial-eyebrow text-brand inline-flex items-center gap-1.5">
                    <HiOutlineMapPin aria-hidden="true" className="w-4 h-4 shrink-0" />
                    <span>{office.city}</span>
                  </p>
                  <h3 className="editorial-h3 text-ink">{office.label}</h3>
                  <p className="text-sm text-muted leading-relaxed">{office.address}</p>
                  <dl className="pt-3 border-t border-border space-y-1.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">Email</dt>
                      <dd className="font-medium text-ink">{office.email}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">{locale === "en" ? "Phone" : "Telepon"}</dt>
                      <dd className="font-medium text-ink">{office.phone}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 md:py-24 bg-ink text-canvas">
        <div className="section-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <h2 className="editorial-h2 text-canvas">
              {locale === "en"
                ? "Ready to align on your upcoming production?"
                : "Siap merencanakan produksi acara Anda berikutnya?"}
            </h2>
            <p className="text-sm text-[#b8b5ae]">
              {locale === "en"
                ? "Explore our seven core services or submit a project brief."
                : "Lihat tujuh layanan inti kami atau ajukan brief proyek secara langsung."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={localizedHref(locale, "/services")}
              className="inline-flex items-center justify-center min-h-[48px] px-6 border border-[#4a4844] text-canvas text-sm font-semibold hover:border-canvas transition-colors rounded-[var(--radius-public)]"
            >
              {messages.common.viewAllServices}
            </Link>
            <Link
              href={localizedHref(locale, "/contact")}
              className="inline-flex items-center justify-center min-h-[48px] px-6 bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors rounded-[var(--radius-public)]"
            >
              {messages.nav.startProject}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
