import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { CompareColleges } from "@/components/compare-colleges";
import { publicContent } from "@/lib/public-content";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { content } = await getContent();
  return {
    title: content.shortlist.label,
    description: content.shortlist.pageDescription,
  };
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
