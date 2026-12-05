import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { publicContent } from "@/lib/public-content";
import { JsonLdScript } from "@/components/json-ld-script";
import { pageMetadata, siteStructuredData } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { content } = await getContent();
  return pageMetadata(content, {
    path: "/",
    description: content.editor.metadata.description,
    image: content.hero.image,
    imageAlt: content.hero.imageCaption,
  });
}
export default async function Page() {
  const { content } = await getContent();
  return (
    <>
      <JsonLdScript data={siteStructuredData(content, await siteUrl())} />
      <PublicSite content={publicContent(content)} page="home" />
    </>
  );
}
