import "server-only";
import { cache } from "react";
import { database, configured } from "./db";
import { seedContent } from "./seed";
import { normalizeContent } from "./normalize-content";
export const getContent = cache(async function getContent() {
  if (!configured())
    return { content: seedContent, mode: "preview" as const, revision: 0 };
  const document = await (
    await database()
  )
    .collection("content")
    .findOne({ key: "site" });
  return {
    content: document ? normalizeContent(document.value) : seedContent,
    mode: "live" as const,
    revision: document?.revision ?? 0,
  };
});
