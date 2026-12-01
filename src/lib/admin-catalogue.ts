import "server-only";
import { bucket } from "./db";
import {
  catalogueDetails,
  cataloguePhotos,
  cataloguePortalPhotos,
} from "./college-catalogue";

export type CatalogueEntry = {
  /** Starter photographs, as URLs this deployment actually serves. */
  photos: string[];
  /** The subset of `photos` that needs a portal credit. */
  portalPhotos: string[];
  credits: { label: string; url: string }[];
};

/**
 * Starter-catalogue photographs for the admin editor.
 *
 * `npm run seed` copies bundled photographs into GridFS and rewrites album
 * URLs to `/api/images/<id>`, recording the original path in
 * `metadata.seedSource`. Resolving the same mapping here means the editor
 * compares like with like, so it never offers (or adds) a duplicate of a photo
 * that an album already contains.
 */
export async function adminCatalogue(
  ids: string[],
  live: boolean,
): Promise<Record<string, CatalogueEntry>> {
  const raw = ids.map((id) => ({
    id,
    photos: cataloguePhotos(id),
    portal: cataloguePortalPhotos(id),
  }));
  const resolved = new Map<string, string>();
  if (live) {
    const sources = [...new Set(raw.flatMap((entry) => entry.photos))];
    if (sources.length) {
      const files = (await bucket()).find({
        "metadata.seedSource": { $in: sources },
      });
      for await (const file of files) {
        const source = file.metadata?.seedSource;
        if (typeof source === "string" && !resolved.has(source))
          resolved.set(source, `/api/images/${file._id.toHexString()}`);
      }
    }
  }
  const url = (path: string) => resolved.get(path) ?? path;
  return Object.fromEntries(
    raw.map(({ id, photos, portal }) => [
      id,
      {
        photos: photos.map(url),
        portalPhotos: portal.map(url),
        credits: portal.length ? catalogueDetails(id).photoCredits : [],
      },
    ]),
  );
}
