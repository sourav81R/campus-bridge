import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content";
import { seedContent } from "@/lib/seed";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

// Built from live content, so new colleges and published pages appear automatically.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const { content } = await getContent().catch(() => ({
    content: seedContent,
  }));
  const now = new Date();
  return [
    ...["", "/about", "/colleges", "/gallery", "/contact", "/compare"].map(
      (path) => ({
        url: `${base}${path}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: path === "" ? 1 : 0.7,
      }),
    ),
    ...content.colleges.map((college) => ({
      url: `${base}/colleges/${college.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...content.editor.pages
      .filter((page) => page.published)
      .map((page) => ({
        url: `${base}/${page.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
  ];
}
