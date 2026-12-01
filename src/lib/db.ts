import "server-only";
import { MongoClient, GridFSBucket } from "mongodb";
const globalMongo = globalThis as typeof globalThis & {
  mongoPromise?: Promise<MongoClient>;
};
export function configured() {
  return Boolean(
    process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes("REPLACE_WITH"),
  );
}
export async function database() {
  if (!configured()) throw new Error("Database is not configured.");
  if (!globalMongo.mongoPromise)
    globalMongo.mongoPromise = new MongoClient(process.env.MONGODB_URI!, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10,
    })
      .connect()
      .catch((e) => {
        globalMongo.mongoPromise = undefined;
        throw e;
      });
  return (await globalMongo.mongoPromise).db(
    process.env.MONGODB_DB || "college_admission",
  );
}
export async function bucket() {
  return new GridFSBucket(await database(), { bucketName: "images" });
}
const globalIndexes = globalThis as typeof globalThis & {
  indexPromise?: Promise<void>;
};
/** Create the indexes the API relies on once per server process, not per request. */
export async function ensureIndexes() {
  const db = await database();
  globalIndexes.indexPromise ??= Promise.all([
    db.collection("content").createIndex({ key: 1 }, { unique: true }),
    db
      .collection("rateLimits")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("rateLimits").createIndex({ key: 1 }, { unique: true }),
    db.collection("enquiries").createIndex({ createdAt: -1 }),
  ])
    .then(() => undefined)
    .catch((e) => {
      globalIndexes.indexPromise = undefined;
      throw e;
    });
  await globalIndexes.indexPromise;
  return db;
}
