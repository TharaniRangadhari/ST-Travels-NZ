import type { MetadataRoute } from "next";

const site = process.env.SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/overseas`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${site}/plan`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${site}/enquiry`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${site}/legal`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
