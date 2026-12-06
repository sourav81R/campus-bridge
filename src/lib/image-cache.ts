import "server-only";
import { ObjectId } from "mongodb";
import sharp from "sharp";
import { bucket } from "./db";
import type { ImageWidth } from "./image-sizes";

/**
 * In-memory cache for photographs served from GridFS.
 *
 * Without it every request reads the file from MongoDB (100–400 ms each on a
 * remote cluster) and every card downloads the full 1800 px original. Stored
 * images never change (an upload always gets a new id), so cached bytes can
 * never go stale.
 *
 * - Bounded by total bytes (least recently used entries are dropped first).
 * - Concurrent requests for the same image share one database read/resize.
 * - Missing images are not cached, so a later upload is never hidden.
 */
const MAX_BYTES = 96 * 1024 * 1024;

type Store = {
  entries: Map<string, Buffer>;
  bytes: number;
  pending: Map<string, Promise<Buffer | null>>;
};
const globalImages = globalThis as typeof globalThis & { imageStore?: Store };
const store = (globalImages.imageStore ??= {
  entries: new Map(),
  bytes: 0,
  pending: new Map(),
});

function remember(key: string, bytes: Buffer) {
  if (bytes.length > MAX_BYTES / 8) return; // never let one file flush the cache
  store.entries.set(key, bytes);
  store.bytes += bytes.length;
  for (const [oldKey, old] of store.entries) {
    if (store.bytes <= MAX_BYTES) break;
    store.entries.delete(oldKey);
    store.bytes -= old.length;
  }
}

async function readOriginal(id: string) {
  const files = await bucket();
  const file = await files.find({ _id: new ObjectId(id) }).next();
  if (!file) return null;
  const chunks: Buffer[] = [];
  for await (const chunk of files.openDownloadStream(file._id))
    chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

/** The stored WebP, resized to `width` when given (never enlarged). */
export async function imageBytes(
  id: string,
  width?: ImageWidth,
): Promise<Buffer | null> {
  const key = `${id}:${width ?? "orig"}`;
  const hit = store.entries.get(key);
  if (hit) {
    // Refresh recency: re-inserting moves it to the end of the Map.
    store.entries.delete(key);
    store.entries.set(key, hit);
    return hit;
  }
  const inFlight = store.pending.get(key);
  if (inFlight) return inFlight;
  const job: Promise<Buffer | null> = (async () => {
    const original: Buffer | null = width
      ? await imageBytes(id)
      : await readOriginal(id);
    if (!original) return null;
    const bytes: Buffer = width
      ? await sharp(original)
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer()
      : original;
    remember(key, bytes);
    return bytes;
  })().finally(() => store.pending.delete(key));
  store.pending.set(key, job);
  return job;
}
