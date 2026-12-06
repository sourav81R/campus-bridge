import { cache } from "react";
import { notFound } from "next/navigation";
import { contentUnavailable, getPublicContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { CollegeDetail } from "@/components/college-detail";
import { publicContent } from "@/lib/public-content";
import { JsonLdScript } from "@/components/json-ld-script";
import { collegeStructuredData, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
// Cached and refreshed every minute; saving in /admin refreshes at once
// (revalidatePath in api/admin/content). Without SITE_URL the pages read the
// request host and therefore render per request instead.
export const revalidate = 60;
/**
 * Prerender every known college at build time. Colleges added later render on
 * their first visit and are cached the same way. If the database is down while
 * building, nothing is prerendered rather than baking in stand-in content.
 */
export async function generateStaticParams() {
  const { content, fallback } = await getPublicContent();
  return fallback ? [] : content.colleges.map((college) => ({ id: college.id }));
}
const getCollege = cache(async (id: string) => {
  const { content, fallback } = await getPublicContent();
  const college = content.colleges.find((c) => c.id === id);
  if (!college) {
    // During an outage the college may still exist in the live content.
    if (fallback) contentUnavailable();
    notFound();
  }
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
