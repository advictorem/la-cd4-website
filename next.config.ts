import type { NextConfig } from "next";

const isProd = process.env.NEXT_PUBLIC_SITE_ENV === "production";
const isDev = process.env.NODE_ENV === "development";
const officialNavbar = process.env.NEXT_PUBLIC_CITY_NAVBAR !== "static"; // the City widget is the default
const googlePlaces = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY); // address suggestions in the District Checker

// Content Security Policy. Third parties are limited to the official City navbar (when enabled)
// and the existing form/map providers that the live site already embeds.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${officialNavbar ? " https://navbar.lacity.org" : ""}${googlePlaces ? " https://maps.googleapis.com" : ""}${isProd ? "" : " https://vercel.live"}`,
  `style-src 'self' 'unsafe-inline'${officialNavbar ? " https://fonts.googleapis.com" : ""}`,
  `font-src 'self' data:${officialNavbar ? " https://fonts.gstatic.com" : ""}`,
  "img-src 'self' data: blob:",
  `connect-src 'self'${googlePlaces ? " https://maps.googleapis.com https://places.googleapis.com" : ""}${isProd ? "" : " https://vercel.live wss://ws-us3.pusher.com"}`,
  `frame-src https://forms.indigov.com https://www.google.com https://docs.google.com${isProd ? "" : " https://vercel.live"}`,
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Everything except an explicitly authorized production build stays out of search engines.
  ...(isProd ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }]),
];

const nextConfig: NextConfig = {
  trailingSlash: true, // matches existing cd4.lacity.gov permalinks
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Old paths that no longer have their own page in the neutral information architecture.
    // Permanent (308): City approved this mapping for launch on 2026-12-14.
    return [
      { source: "/initiatives", destination: "/topics-resources/", permanent: true },
      { source: "/meet-nithya", destination: "/district-4/", permanent: true },
      { source: "/team", destination: "/district-4/", permanent: true },
      { source: "/the-latest", destination: "/", permanent: true },
      { source: "/press-kit", destination: "/", permanent: true },
      { source: "/press-releases/annual-reports", destination: "/", permanent: true },
      { source: "/certificate-requests", destination: "/need-help/", permanent: true },
      { source: "/job-openings", destination: "/district-4/", permanent: true },
      { source: "/contact", destination: "/need-help/", permanent: true },
      { source: "/about", destination: "/district-4/", permanent: true },
    ];
  },
};

export default nextConfig;
