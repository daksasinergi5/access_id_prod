import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import {
  getOffices,
  getPublishedPageSections,
  getPublishedServices,
  getSeoForRoute,
  getSiteSettingsMap,
} from "@/modules/content/queries";
import { RfpForm } from "@/components/public/RfpForm";
import { FaqAccordion, type FaqItem } from "@/components/public/FaqAccordion";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "id";
  const seo = await getSeoForRoute("contact", locale);
  return {
    title: seo?.title || (locale === "en" ? "Contact & RFP" : "Kontak & RFP"),
    description: seo?.description,
    alternates: {
      canonical: `/${locale}/contact`,
      languages: { id: "/id/contact", en: "/en/contact" },
    },
  };
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ service?: string; event?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw;
  const messages = getMessages(locale);

  const sp = await searchParams;
  const [services, offices, settings, homeSections] = await Promise.all([
    getPublishedServices(locale),
    getOffices(locale),
    getSiteSettingsMap(),
    getPublishedPageSections("home"),
  ]);

  const faqSection = homeSections.find((s) => s.sectionType === "faq");
  const faqData = (faqSection?.data[locale] || faqSection?.data.id || null) as
    | { eyebrow?: string; heading?: string; intro?: string; items?: FaqItem[] }
    | null;

  const whatsapp =
    (settings.brand?.whatsappNumber as string | undefined) || "6281100000000";

  return (
    <div>
      <section className="section-spacing bg-canvas border-b border-border">
        <div className="section-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <p className="editorial-eyebrow text-brand">{messages.rfp.eyebrow}</p>
              <h1 className="editorial-display-lg text-ink">{messages.rfp.heading}</h1>
              <p className="text-base text-muted leading-relaxed">{messages.rfp.intro}</p>
            </div>

            <div className="space-y-6 pt-6 border-t border-border">
              {offices.map((office) => (
                <div key={office.id} className="space-y-1">
                  <p className="font-display text-lg font-semibold text-ink">{office.label}</p>
                  <p className="text-sm text-muted">{office.address}</p>
                  <p className="text-sm text-ink font-medium">{office.email}</p>
                  <p className="text-xs text-muted">{office.phone}</p>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <a
                href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center min-h-[46px] px-5 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)]"
              >
                {messages.common.whatsappDirect}
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <RfpForm
              locale={locale}
              messages={messages}
              services={services.map((s) => ({ slug: s.slug, title: s.title }))}
              initialServiceSlug={sp.service || ""}
              initialEventType={sp.event || ""}
            />
          </div>
        </div>
      </section>

      {faqData?.items && faqData.items.length > 0 && (
        <FaqAccordion
          locale={locale}
          eyebrow={faqData.eyebrow || "FAQ"}
          heading={
            faqData.heading ||
            (locale === "en" ? "Frequently Asked Questions" : "Pertanyaan Umum")
          }
          intro={faqData.intro}
          items={faqData.items}
          showContactLink={false}
          surface="surface"
        />
      )}
    </div>
  );
}
