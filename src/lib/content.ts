import "server-only";
import { cache } from "react";
import { database, configured } from "./db";
import { seedContent } from "./seed";
import { normalizeContent } from "./normalize-content";
import type { SiteContent } from "./schema";

export type ContentResult = {
  content: SiteContent;
  mode: "preview" | "live";
  revision: number;
  updatedAt: Date | undefined;
  /** True when the database failed and the starter content stands in for it. */
  fallback?: boolean;
};

/**
 * The saved site content. Throws if the database is configured but cannot be
 * reached: admin and write paths must never act on stand-in content.
 */
export const getContent = cache(async function getContent(): Promise<ContentResult> {
  if (!configured())
    return {
      content: seedContent,
      mode: "preview",
      revision: 0,
      updatedAt: undefined,
    };
  const document = await (
    await database()
  )
    .collection("content")
    .findOne({ key: "site" });
  const saved = document?.updatedAt ?? document?.createdAt;
  return {
    content: document ? normalizeContent(document.value) : seedContent,
    mode: "live",
    revision: document?.revision ?? 0,
    // When the content was last published; used for sitemap <lastmod>.
    updatedAt: saved instanceof Date ? saved : undefined,
  };
});

/**
 * How long public pages reuse content between database reads. Saving in the
 * admin studio clears it at once (invalidateContentCache); the TTL only
 * bounds staleness when several server instances share one database.
 */
const CONTENT_TTL_MS = 30_000;
const globalContent = globalThis as typeof globalThis & {
  contentCache?: { value: ContentResult; at: number };
  contentPending?: Promise<ContentResult>;
  contentGeneration?: number;
};

/** getContent() shared across requests, so most page views skip MongoDB. */
async function sharedContent(): Promise<ContentResult> {
  const cached = globalContent.contentCache;
  if (cached && Date.now() - cached.at < CONTENT_TTL_MS) return cached.value;
  if (globalContent.contentPending) return globalContent.contentPending;
  // Concurrent visitors after expiry share one database read. A save that
  // lands while it is running bumps the generation, so its (possibly older)
  // result is returned to those visitors but not cached.
  const generation = globalContent.contentGeneration ?? 0;
  const pending = getContent()
    .then((value) => {
      if ((globalContent.contentGeneration ?? 0) === generation)
        globalContent.contentCache = { value, at: Date.now() };
      return value;
    })
    .finally(() => {
      if (globalContent.contentPending === pending)
        globalContent.contentPending = undefined;
    });
  globalContent.contentPending = pending;
  return pending;
}

/** Drop the shared content so the next page view reads the database. */
export function invalidateContentCache() {
  globalContent.contentGeneration = (globalContent.contentGeneration ?? 0) + 1;
  globalContent.contentCache = undefined;
  globalContent.contentPending = undefined;
}

/**
 * Content for public pages. If the database is down, visitors get the bundled
 * starter content instead of an error page. `fallback` tells routes to avoid a
 * 404 for pages that may only exist in the live content (see
 * `contentUnavailable`).
 */
export const getPublicContent = cache(async function getPublicContent(): Promise<ContentResult> {
  try {
    return await sharedContent();
  } catch (e) {
    console.error(
      `Content database unavailable (${e instanceof Error ? e.name : "Error"}); serving starter content.`,
    );
    return {
      content: seedContent,
      mode: "live",
      revision: 0,
      updatedAt: undefined,
      fallback: true,
    };
  }
});

/**
 * Raised instead of notFound() while serving fallback content: the page may
 * exist in the live database, so the error page (HTTP 500) is shown rather
 * than a 404 that would tell search engines it was removed.
 */
export function contentUnavailable(): never {
  throw new Error("Content database unavailable.");
}
