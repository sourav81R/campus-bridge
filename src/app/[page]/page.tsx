import { notFound } from "next/navigation";
import { getContent } from "@/lib/content";
import { PublicSite } from "@/components/public-site";
import { publicContent } from "@/lib/public-content";
export const dynamic = "force-dynamic";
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
  if (custom) return { title: custom.title, description: custom.description };
  if (
    page === "about" ||
    page === "colleges" ||
    page === "gallery" ||
    page === "contact"
  ) {
    return {
      title: content.nav[page] || page.charAt(0).toUpperCase() + page.slice(1),
    };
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
  if (
    !["about", "colleges", "gallery", "contact"].includes(page) &&
    !content.editor.pages.some((item) => item.slug === page && item.published)
  )
    notFound();
  return <PublicSite content={publicContent(content)} page={page} />;
}
