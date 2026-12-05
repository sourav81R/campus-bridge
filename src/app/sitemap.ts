import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content";
import { seedContent } from "@/lib/seed";
import { siteUrl } from "@/lib/site-url";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Served at /sitemap.xml and built from live content, so new colleges and
 * published pages appear automatically.
 *
 * - `lastModified` is the time the content was last published, not "now":
 *   a date that changes on every request teaches Google to ignore it.
 * - College, home, about and gallery entries list their photographs as image
 *   sitemap entries so they can appear in Google Images.
 * - /compare is left out: it is built from each visitor's on-device shortlist
 *   and is marked noindex.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const { content, updatedAt } = await getContent().catch(() => ({
    content: seedContent,
    updatedAt: undefined,
  }));
  const lastModified = updatedAt;
  const images = (urls: (string | undefined)[]) => {
    const list = [
      ...new Set(urls.filter((u): u is string => Boolean(u))),
    ].map((u) => absoluteUrl(base, u));
    return list.length ? { images: list.slice(0, 1000) } : {};
  };
  const entry = (
    path: string,
    priority: number,
    changeFrequency: "weekly" | "monthly",
    pictures: (string | undefined)[] = [],
  ): MetadataRoute.Sitemap[number] => ({
    url: `${base}${path}`,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
    ...images(pictures),
  });
  return [
    entry("", 1, "weekly", [content.hero.image]),
    entry("/colleges", 0.9, "weekly"),
    ...content.colleges.map((college) =>
      entry(`/colleges/${college.id}`, 0.8, "monthly", college.images),
    ),
    entry("/about", 0.6, "monthly", [content.about.image]),
    entry(
      "/gallery",
      0.6,
      "monthly",
      content.colleges.flatMap((college) => college.images),
    ),
    entry("/contact", 0.6, "monthly"),
    ...content.editor.pages
      .filter((page) => page.published)
      .map((page) => entry(`/${page.slug}`, 0.5, "monthly")),
  ];
}
