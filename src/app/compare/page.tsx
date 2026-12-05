import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { CompareColleges } from "@/components/compare-colleges";
import { publicContent } from "@/lib/public-content";
import { pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { content } = await getContent();
  // The comparison is built from each visitor's on-device shortlist, so a
  // crawler only ever sees an empty page. Keep it out of the index (links on
  // it are still followed) and out of the sitemap.
  return pageMetadata(content, {
    title: content.shortlist.label,
    description: content.shortlist.pageDescription,
    path: "/compare",
    noindex: true,
  });
}
export default async function ComparePage() {
  const { content } = await getContent();
  const site = publicContent(content);
  return (
    <PublicSite content={site} page="compare">
      <CompareColleges content={site} />
    </PublicSite>
  );
}
