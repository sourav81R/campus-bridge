import { MongoClient, GridFSBucket } from "mongodb";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { seedContent } from "../src/lib/seed";
const uri = process.env.MONGODB_URI;
if (!uri || uri.includes("REPLACE_WITH"))
  throw Error("Configure MONGODB_URI in .env first.");
async function main() {
  const client = await new MongoClient(uri!).connect();
  try {
    const db = client.db(process.env.MONGODB_DB || "college_admission");
    await db.collection("content").createIndex({ key: 1 }, { unique: true });
    await db
      .collection("rateLimits")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await db.collection("rateLimits").createIndex({ key: 1 }, { unique: true });
    await db.collection("enquiries").createIndex({ createdAt: -1 });
    if (await db.collection("content").findOne({ key: "site" })) {
      console.log("Existing content preserved.");
      return;
    }
    const content = structuredClone(seedContent),
      bucket = new GridFSBucket(db, { bucketName: "images" }),
      mapping = new Map<string, string>();
    const paths = new Set([
      content.hero.image,
      content.about.image,
      ...content.colleges.flatMap((c) => c.images),
    ]);
    for (const source of paths) {
      const existing = await bucket
        .find({ "metadata.seedSource": source })
        .next();
      if (existing) {
        mapping.set(source, `/api/images/${existing._id.toHexString()}`);
        continue;
      }
      const bytes = await sharp(
        await readFile(path.join(process.cwd(), "public", source)),
      )
        .rotate()
        .webp({ quality: 85 })
        .toBuffer();
      const stream = bucket.openUploadStream(path.basename(source) + ".webp", {
        metadata: { contentType: "image/webp", seedSource: source },
      });
      await new Promise<void>((resolve, reject) => {
        stream.on("finish", resolve).on("error", reject);
        stream.end(bytes);
      });
      mapping.set(source, `/api/images/${stream.id.toHexString()}`);
    }
    content.hero.image = mapping.get(content.hero.image)!;
    content.about.image = mapping.get(content.about.image)!;
    for (const college of content.colleges)
      college.images = college.images.map((url) => mapping.get(url)!);
    const result = await db
      .collection("content")
      .updateOne(
        { key: "site" },
        {
          $setOnInsert: {
            key: "site",
            value: content,
            revision: 1,
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );
    console.log(
      result.upsertedCount
        ? "Starter content and campus images created in MongoDB."
        : "Existing content preserved.",
    );
  } finally {
    await client.close();
  }
}
main().catch((error: unknown) => {
  // Driver messages describe the failure (DNS, auth, network) without echoing
  // the connection string's password.
  console.error(
    "Seeding failed. Check MongoDB credentials and network access.\n" +
      (error instanceof Error ? `${error.name}: ${error.message}` : ""),
  );
  process.exitCode = 1;
});
