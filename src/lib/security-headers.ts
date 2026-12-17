// The site's Content Security Policy and https-only headers, in one place.
//
// next.config.ts sends the policy on every response; its headers are fixed when the image is
// built. Whether the site is served over https (SITE_URL) is only known when the server starts,
// so src/proxy.ts adds HSTS and re-sends the policy with upgrade-insecure-requests at request
// time. A header set in the proxy replaces the one from next.config.ts, which is why the proxy
// sends the whole policy rather than just the extra directive. D-21.

/**
 * Content Security Policy. Next.js inlines small scripts, so script-src allows 'unsafe-inline'
 * rather than using per-request nonces: nonces would force every page (including the static
 * marketing pages) to render on each request. Everything else is locked to this site, and
 * frames, plugins and form posts to other sites are blocked.
 */
export function contentSecurityPolicy({ dev = false, https = false } = {}): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com https://upload.wikimedia.org https://thumb.wikimedia.org",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/** Headers the proxy sets when the site is served over https; none otherwise. */
export function httpsHeaders(siteUrl: string | undefined, dev = false): Record<string, string> {
  if (!siteUrl?.startsWith("https://")) return {};
  return {
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "Content-Security-Policy": contentSecurityPolicy({ dev, https: true }),
  };
}
