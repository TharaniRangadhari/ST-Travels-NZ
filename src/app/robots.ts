import type { MetadataRoute } from "next";

const site = process.env.SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/advisor", "/trips", "/account", "/login", "/signup", "/search"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
