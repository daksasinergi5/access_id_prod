import { notFound } from "next/navigation";
import { isValidLocale, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import {
  getHeaderNavigation,
  getOffices,
  getPublishedServices,
  getSiteSettingsMap,
} from "@/modules/content/queries";
import { SiteHeader } from "@/components/public/SiteHeader";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import { BackToTopButton } from "@/components/motion/BackToTopButton";

export default async function PublicLocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) {
    notFound();
  }
  const locale: Locale = rawLocale;
  const messages = getMessages(locale);

  const [navItems, offices, services, settings] = await Promise.all([
    getHeaderNavigation(locale),
    getOffices(locale),
    getPublishedServices(locale),
    getSiteSettingsMap(),
  ]);

  const wordmark =
    (settings.brand?.wordmark as string | undefined) || messages.brand.short;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Access Indonesia",
    url: siteUrl,
    description: messages.brand.tagline,
    areaServed: "ID",
    location: offices.map((o) => ({
      "@type": "Place",
      name: o.label,
      address: o.address,
    })),
  };

  return (
    <div lang={locale} className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SmoothScrollProvider />
      <a href="#main-content" className="skip-link">
        {messages.nav.skipToContent}
      </a>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      <SiteHeader
        locale={locale}
        messages={messages}
        navItems={navItems}
        wordmark={wordmark}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      <SiteFooter
        locale={locale}
        messages={messages}
        offices={offices}
        services={services.map((s) => ({ slug: s.slug, title: s.title }))}
      />

      <BackToTopButton locale={locale} />
    </div>
  );
}
