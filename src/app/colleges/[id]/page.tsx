import { cache } from "react";
import { notFound } from "next/navigation";
import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { CollegeDetail } from "@/components/college-detail";
import { publicContent } from "@/lib/public-content";
import { JsonLdScript } from "@/components/json-ld-script";
import { collegeStructuredData, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
export const dynamic = "force-dynamic";
const getCollege = cache(async (id: string) => {
  const { content } = await getContent();
  const college = content.colleges.find((c) => c.id === id);
  if (!college) notFound();
  return { content, college };
});
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { content, college } = await getCollege(id);
  return pageMetadata(content, {
    title: `${college.name}: Courses & Admission`,
    description: college.details.overview || college.description,
    path: `/colleges/${college.id}`,
    image: college.images[0],
    imageAlt: `${college.name} campus, ${college.location}`,
  });
}
export default async function CollegePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { content, college } = await getCollege(id);
  const site = publicContent(content);
  return (
    <>
      <JsonLdScript
        data={collegeStructuredData(content, college, await siteUrl())}
      />
      <PublicSite content={site} page="colleges">
        <CollegeDetail key={college.id} college={college} content={site} />
      </PublicSite>
    </>
  );
}
