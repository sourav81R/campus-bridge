import { getPublicContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { CompareColleges } from "@/components/compare-colleges";
import { publicContent } from "@/lib/public-content";
import { pageMetadata } from "@/lib/seo";
// Cached and refreshed every minute; saving in /admin refreshes at once
// (revalidatePath in api/admin/content). Without SITE_URL the pages read the
// request host and therefore render per request instead.
export const revalidate = 60;
export async function generateMetadata() {
  const { content } = await getPublicContent();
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
  const { content } = await getPublicContent();
  const site = publicContent(content);
  return (
    <PublicSite content={site} page="compare">
      <CompareColleges content={site} />
    </PublicSite>
  );
}
