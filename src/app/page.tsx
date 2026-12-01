import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { publicContent } from "@/lib/public-content";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { content } = await getContent();
  return <PublicSite content={publicContent(content)} page="home" />;
}
