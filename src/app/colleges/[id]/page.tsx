import { cache } from "react";
import { notFound } from "next/navigation";
import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { CollegeDetail } from "@/components/college-detail";
import { publicContent } from "@/lib/public-content";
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
  const { college } = await getCollege(id);
  return {
    title: college.name,
    description: college.description.slice(0, 160),
  };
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
    <PublicSite content={site} page="colleges">
      <CollegeDetail key={college.id} college={college} content={site} />
    </PublicSite>
  );
}
