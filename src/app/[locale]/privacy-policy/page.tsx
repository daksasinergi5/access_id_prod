import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, type Locale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  return {
    title: locale === "en" ? "Privacy Policy" : "Kebijakan Privasi",
    alternates: {
      canonical: `/${locale}/privacy-policy`,
      languages: { id: "/id/privacy-policy", en: "/en/privacy-policy" },
    },
  };
}

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;

  const sections =
    locale === "en"
      ? [
          {
            heading: "1. Information Collected",
            body: "When you submit a proposal request (RFP) through this website, we collect your name, company or institution name, work email address, WhatsApp number, and event brief details.",
          },
          {
            heading: "2. Purpose of Processing",
            body: "Inquiry data is used solely to review project feasibility, prepare event proposals, coordinate consultations, and maintain internal sales pipeline records.",
          },
          {
            heading: "3. Access Controls & Retention",
            body: "Client inquiry records are stored in our database and restricted through server-side role-based access control (RBAC) exclusively to authorized Access Indonesia Sales and Super Admin personnel. We do not sell or transfer inquiry data to third-party brokers.",
          },
          {
            heading: "4. Your Data Rights",
            body: "You may request access, correction, or deletion of your submitted inquiry data at any time by contacting Access Indonesia through the official contact channels listed on our Contact page.",
          },
        ]
      : [
          {
            heading: "1. Data yang Dikumpulkan",
            body: "Ketika Anda mengirimkan permohonan proposal (RFP) melalui situs ini, kami mengumpulkan nama lengkap, nama perusahaan atau instansi, alamat email resmi, nomor WhatsApp, serta rincian brief acara yang Anda sampaikan.",
          },
          {
            heading: "2. Tujuan Penggunaan Data",
            body: "Data permohonan digunakan semata-mata untuk meninjau kelayakan teknis proyek, menyusun proposal penawaran, menjadwalkan konsultasi, serta mencatat riwayat tindak lanjut internal.",
          },
          {
            heading: "3. Pembatasan Akses & Penyimpanan",
            body: "Seluruh data calon klien disimpan dalam basis data dengan pembatasan hak akses berbasis peran (RBAC) di sisi server dan hanya dapat dibuka oleh personel Sales dan Super Admin Access Indonesia yang berwenang. Kami tidak memperjualbelikan data kepada pihak ketiga.",
          },
          {
            heading: "4. Hak Pemilik Data",
            body: "Anda berhak meminta akses, pembaruan, maupun penghapusan data permohonan Anda kapan saja dengan menghubungi Access Indonesia melalui kanal resmi pada halaman Kontak.",
          },
        ];

  return (
    <section className="section-spacing bg-canvas">
      <div className="section-container max-w-3xl space-y-10">
        <div className="space-y-3 border-b border-border pb-8">
          <p className="editorial-eyebrow text-muted">
            {locale === "en" ? "LEGAL & DATA GOVERNANCE" : "LEGAL & TATA KELOLA DATA"}
          </p>
          <h1 className="editorial-h1 text-ink">
            {locale === "en" ? "Privacy Policy" : "Kebijakan Privasi"}
          </h1>
          <p className="text-sm text-muted">Access Indonesia Digital Platform</p>
        </div>

        <div className="space-y-8">
          {sections.map((s) => (
            <section key={s.heading} className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-ink">{s.heading}</h2>
              <p className="text-base text-muted leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
