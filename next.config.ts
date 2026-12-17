import type { NextConfig } from "next";
import { contentSecurityPolicy } from "./src/lib/security-headers";

const isDev = process.env.NODE_ENV !== "production";
// HTTPS-only headers are added at request time by src/proxy.ts (see src/lib/security-headers.ts).

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy({ dev: isDev }) },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Lets the browser tests run their own server next to `npm run dev` (see playwright.config.ts).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Container builds set NEXT_OUTPUT=standalone: the build then holds only the files the server
  // needs (no full node_modules), so the image is small. Local runs keep `next start`.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  poweredByHeader: false,
  experimental: {
    // Enables forbidden(), so advisor-only pages answer a signed-in client with 403.
    authInterrupts: true,
  },
  images: {
    // Photos are resized per screen and served as AVIF or WebP, then cached for 30 days
    // (they rarely change), so phones download a fraction of the original size.
    formats: ["image/avif", "image/webp"],
    // 60 for large background photos (the hero), 75 for everything else.
    qualities: [60, 75],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Destination photos from Unsplash (free to use under the Unsplash License).
    // Place photos from Wikimedia Commons, shown with a credit.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Private pages must never be stored by shared caches.
      { source: "/(trips|advisor|account)/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};

export default nextConfig;
