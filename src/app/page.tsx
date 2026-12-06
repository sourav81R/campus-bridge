import { getPublicContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { publicContent } from "@/lib/public-content";
import { JsonLdScript } from "@/components/json-ld-script";
import { pageMetadata, siteStructuredData } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
// Cached and refreshed every minute; saving in /admin refreshes at once
// (revalidatePath in api/admin/content). Without SITE_URL the pages read the
// request host and therefore render per request instead.
export const revalidate = 60;
export async function generateMetadata() {
  const { content } = await getPublicContent();
  return pageMetadata(content, {
    path: "/",
    description: content.editor.metadata.description,
    image: content.hero.image,
    imageAlt: content.hero.imageCaption,
  });
}
export default async function Page() {
  const { content } = await getPublicContent();
  return (
    <>
      <JsonLdScript data={siteStructuredData(content, await siteUrl())} />
      <PublicSite content={publicContent(content)} page="home" />
    </>
  );
}
