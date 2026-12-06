import { notFound } from "next/navigation";
import { contentUnavailable, getPublicContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { publicContent } from "@/lib/public-content";
import { JsonLdScript } from "@/components/json-ld-script";
import {
  breadcrumbs,
  collegeListStructuredData,
  pageMetadata,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
import type { SiteContent } from "@/lib/schema";
// Cached and refreshed every minute; saving in /admin refreshes at once
// (revalidatePath in api/admin/content). Without SITE_URL the pages read the
// request host and therefore render per request instead.
export const revalidate = 60;
const builtIn = ["about", "colleges", "gallery", "contact"] as const;
type BuiltIn = (typeof builtIn)[number];
const isBuiltIn = (page: string): page is BuiltIn =>
  (builtIn as readonly string[]).includes(page);
/** Prerender the built-in pages at build time; custom pages render on first visit. */
export function generateStaticParams() {
  return builtIn.map((page) => ({ page }));
}
function builtInCopy(content: SiteContent, page: BuiltIn) {
  const section = {
    about: content.about,
    colleges: content.collegesPage,
    gallery: content.gallery,
    contact: content.contact,
  }[page];
  return {
    title:
      content.nav[page] || page.charAt(0).toUpperCase() + page.slice(1),
    heading: section.title,
    description: section.description,
  };
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const { content } = await getPublicContent();
  const custom = content.editor.pages.find(
    (item) => item.slug === page && item.published,
  );
  if (custom)
    return pageMetadata(content, {
      title: custom.title,
      description: custom.description,
      path: `/${custom.slug}`,
    });
  if (isBuiltIn(page)) {
    const copy = builtInCopy(content, page);
    return pageMetadata(content, {
      title: copy.title,
      description: copy.description,
      path: `/${page}`,
      image:
        page === "about"
          ? content.about.image
          : page === "colleges" || page === "gallery"
            ? content.colleges.find((c) => c.images.length)?.images[0]
            : undefined,
    });
  }
  return {};
}
export default async function Page({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const { content, fallback } = await getPublicContent();
  const custom = content.editor.pages.find(
    (item) => item.slug === page && item.published,
  );
  if (!isBuiltIn(page) && !custom) {
    // During an outage a custom page may still exist in the live content.
    if (fallback) contentUnavailable();
    notFound();
  }
  const base = await siteUrl();
  const structured =
    page === "colleges"
      ? collegeListStructuredData(content, base)
      : {
          "@context": "https://schema.org",
          ...breadcrumbs(base, [
            { name: content.nav.home || "Home", path: "/" },
            {
              name: custom
                ? custom.title
                : builtInCopy(content, page as BuiltIn).title,
              path: `/${page}`,
            },
          ]),
        };
  return (
    <>
      <JsonLdScript data={structured} />
      <PublicSite content={publicContent(content)} page={page} />
    </>
  );
}
