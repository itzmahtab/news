import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, defaultLocale, isLocale, negotiateLocale } from "./lib/i18n/config";

const SESSION_COOKIES = ["__Host-kk_session", "kk_session"];

/** Old hostnames that permanently redirect to the canonical SITE_URL host. */
const LEGACY_HOSTS = new Set(["blog.coutechnova.xyz"]);

function buildCsp(nonce: string, isDev: boolean) {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // React style attributes need inline styles; scripts remain nonce-locked.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    `media-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isDev = process.env.NODE_ENV === "development";

  // 0) Legacy domain → canonical domain (keeps path + query, 301 for SEO).
  // On Workers the Host header is normalised to SITE_URL; request.url keeps the real hostname.
  if (LEGACY_HOSTS.has(new URL(request.url).hostname)) {
    const target = new URL(pathname + search, process.env.SITE_URL || "https://blog.mahtabmahi.me");
    return NextResponse.redirect(target, 301);
  }

  // 1) Bare root → language-prefixed home (cookie, then Accept-Language).
  if (pathname === "/") {
    const fromCookie = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(fromCookie) ? fromCookie : negotiateLocale(request.headers.get("accept-language"));
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    return NextResponse.redirect(url, 307);
  }

  // 2) Optimistic admin gate (real check happens server-side on every page/action).
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  if (isAdmin && !pathname.startsWith("/admin/login") && !pathname.startsWith("/admin/setup")) {
    const hasSession = SESSION_COOKIES.some((c) => request.cookies.has(c));
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url, 307);
    }
  }

  // 3) Locale for <html lang>: from the path for public pages, from the cookie for admin.
  const first = pathname.split("/")[1];
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(first) ? first : isLocale(cookieLocale) ? cookieLocale : defaultLocale;

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-locale", locale);
  requestHeaders.set("x-pathname", pathname + search);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  if (!isDev) response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (isAdmin) {
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  // Remember an explicit language choice made through the URL.
  if (isLocale(first) && cookieLocale !== first) {
    response.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|icon.svg|media/|api/track).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
