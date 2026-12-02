import Link from "next/link";
import { localizedHref, type Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

type OfficeItem = {
  id: string;
  city: string;
  label: string;
  address: string;
  phone: string;
  email: string;
};

type ServiceLink = {
  slug: string;
  title: string;
};

type Props = {
  locale: Locale;
  messages: Messages;
  offices: OfficeItem[];
  services: ServiceLink[];
};

export function SiteFooter({ locale, messages, offices, services }: Props) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-canvas border-t border-[#2c2b29]">
      <div className="section-container py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-16 border-b border-[#2c2b29]">
          {/* Brand & Offices */}
          <div className="md:col-span-5 space-y-6">
            <img
              src="/brand/logo-wh.png"
              alt="Access Indonesia"
              width={239}
              height={81}
              loading="lazy"
              className="h-11 md:h-12 w-auto object-contain"
            />
            <p className="editorial-eyebrow text-[#b8b5ae]">{messages.brand.tagline}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {offices.map((office) => (
                <div key={office.id} className="space-y-1.5">
                  <p className="text-sm font-semibold text-canvas">{office.label}</p>
                  <p className="text-sm text-[#b8b5ae] leading-relaxed">{office.address}</p>
                  <p className="text-xs text-[#b8b5ae]">{office.email}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-2 space-y-4">
            <h2 className="editorial-eyebrow text-[#b8b5ae]">{messages.footer.navigation}</h2>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/about", label: messages.nav.about },
                { href: "/services", label: messages.nav.services },
                { href: "/works", label: messages.nav.works },
                { href: "/clients", label: messages.nav.clients },
                { href: "/gallery", label: messages.nav.gallery },
                { href: "/company-profile", label: messages.nav.companyProfile },
                { href: "/contact", label: messages.nav.contact },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={localizedHref(locale, item.href)}
                    className="text-canvas hover:text-brand transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div className="md:col-span-3 space-y-4">
            <h2 className="editorial-eyebrow text-[#b8b5ae]">{messages.footer.services}</h2>
            <ul className="space-y-2.5 text-sm">
              {services.map((svc) => (
                <li key={svc.slug}>
                  <Link
                    href={localizedHref(locale, `/services/${svc.slug}`)}
                    className="text-canvas hover:text-brand transition-colors"
                  >
                    {svc.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Internal CMS */}
          <div className="md:col-span-2 space-y-4">
            <h2 className="editorial-eyebrow text-[#b8b5ae]">{messages.footer.legal}</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href={localizedHref(locale, "/privacy-policy")}
                  className="text-canvas hover:text-brand transition-colors"
                >
                  {messages.nav.privacy}
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="text-[#b8b5ae] hover:text-canvas transition-colors"
                >
                  {messages.footer.cmsAccess}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Designed Typographic Close */}
        <div className="pt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <p
            aria-hidden="true"
            className="font-display font-bold tracking-[-0.05em] leading-[0.88] text-[clamp(2.5rem,9vw,7.5rem)] text-[#242321] select-none"
          >
            ACCESS.
          </p>
          <p className="text-xs text-[#b8b5ae]">
            &copy; {year} Access Indonesia. {messages.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
