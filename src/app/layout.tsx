import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Access Indonesia | Event, Creative & Digital Solutions",
    template: "%s | Access Indonesia",
  },
  description:
    "National event production, MICE, live concerts, brand activation, multimedia design, and digital registration systems in Indonesia.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#003A74",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className="antialiased"
    >
      <body
        suppressHydrationWarning
        className="min-h-dvh flex flex-col bg-canvas text-ink"
      >
        {children}
      </body>
    </html>
  );
}
