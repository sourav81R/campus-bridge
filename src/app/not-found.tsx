import Link from "next/link";
import { getPublicContent } from "@/lib/content";

/** The 404 page. Its wording is edited in /admin (Site settings → labels). */
export default async function NotFound() {
  const { content } = await getPublicContent();
  const t = content.labels;
  return (
    <main className="container section">
      <p className="eyebrow">{t.notFoundEyebrow}</p>
      <h1>{t.notFoundTitle}</h1>
      <p>{t.notFoundBody}</p>
      <Link href="/" className="button">
        {t.notFoundButton}
      </Link>
    </main>
  );
}
