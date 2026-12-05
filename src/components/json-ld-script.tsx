import { jsonLd } from "@/lib/json-ld";

/** Server-rendered schema.org structured data, escaped for safe embedding. */
export function JsonLdScript({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLd(data) }}
    />
  );
}
