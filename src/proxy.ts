import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { DEFAULT_LOCALE, isValidLocale } from "@/lib/i18n";

const PUBLIC_UNPREFIXED_PATHS = new Set([
  "/about",
  "/services",
  "/works",
  "/clients",
  "/gallery",
  "/company-profile",
  "/contact",
  "/privacy-policy",
]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never localize API, Next internals, static assets, sitemap/robots, or CMS admin
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/media") ||
    pathname.startsWith("/uploads") ||
    pathname.startsWith("/documents") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Redirect accidental localized /id/admin or /en/admin to /admin
  if (/^\/(id|en)\/admin(\/|$)/.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/(id|en)/, "");
    return NextResponse.redirect(url);
  }

  // CMS admin routes must never be indexed by search engines
  if (pathname.startsWith("/admin")) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  // Legacy alias /portfolio -> /id/works (301)
  if (pathname === "/portfolio") {
    const url = request.nextUrl.clone();
    url.pathname = `/${DEFAULT_LOCALE}/works`;
    return NextResponse.redirect(url, 301);
  }

  const firstSegment = pathname.split("/").filter(Boolean)[0];
  if (firstSegment && isValidLocale(firstSegment)) {
    return NextResponse.next();
  }

  // Redirect root and unprefixed public routes to preferred or default locale
  const cookieLocale = request.cookies.get("access_locale")?.value;
  const targetLocale =
    cookieLocale && isValidLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;

  if (
    pathname === "/" ||
    PUBLIC_UNPREFIXED_PATHS.has(pathname) ||
    pathname.startsWith("/services/") ||
    pathname.startsWith("/works/")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/${targetLocale}` : `/${targetLocale}${pathname}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|pdf|mp4|webm)$).*)"],
};
