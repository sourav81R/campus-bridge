import { notFound } from "next/navigation";
import { getContent } from "@/lib/content";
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
export const dynamic = "force-dynamic";
const builtIn = ["about", "colleges", "gallery", "contact"] as const;
type BuiltIn = (typeof builtIn)[number];
const isBuiltIn = (page: string): page is BuiltIn =>
  (builtIn as readonly string[]).includes(page);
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
  const { content } = await getContent();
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
  const { content } = await getContent();
  const custom = content.editor.pages.find(
    (item) => item.slug === page && item.published,
  );
  if (!isBuiltIn(page) && !custom) notFound();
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
