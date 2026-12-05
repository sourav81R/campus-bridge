import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

/**
 * Served at /robots.txt. The admin studio and the JSON APIs are not for
 * search engines, but campus photographs are served from /api/images/, so that
 * path stays crawlable for Google Images. Google applies the most specific
 * (longest) matching rule, so "Allow: /api/images/" wins over "Disallow: /api/".
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/images/"],
      disallow: ["/admin", "/api/"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
