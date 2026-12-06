import {
  requireAdmin,
  errorResponse,
  checkOrigin,
  HttpError,
} from "@/lib/auth";
import { configured, ensureIndexes } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getContent, invalidateContentCache } from "@/lib/content";
import { contentSchema } from "@/lib/schema";
import { adminCatalogue } from "@/lib/admin-catalogue";
export const runtime = "nodejs";
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const data = await getContent();
    return Response.json({
      ...data,
      catalogue: await adminCatalogue(
        data.content.colleges.map((college) => college.id),
        configured(),
      ),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function PUT(req: Request) {
  try {
    checkOrigin(req);
    const user = await requireAdmin(req);
    const raw = await req.text();
    if (raw.length > 500000) throw new HttpError(413, "Content is too large.");
    let body: { content?: unknown; revision?: unknown };
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "Invalid request.");
    }
    if (!body || typeof body !== "object")
      throw new HttpError(400, "Invalid request.");
    const parsed = contentSchema.safeParse(body.content);
    if (!parsed.success)
      return Response.json(
        {
          error: parsed.error.issues
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("\n"),
        },
        { status: 400 },
      );
    const revision = body.revision;
    if (typeof revision !== "number" || !Number.isInteger(revision) || revision < 0)
      throw new HttpError(400, "Invalid revision.");
    const db = await ensureIndexes();
    try {
      const result = await db.collection("content").updateOne(
        { key: "site", revision },
        {
          $set: {
            value: parsed.data,
            updatedAt: new Date(),
            updatedBy: user.uid,
          },
          $inc: { revision: 1 },
        },
        { upsert: revision === 0 },
      );
      if (!result.matchedCount && !result.upsertedCount)
        throw new HttpError(
          409,
          "Content changed in another session. Reload before saving.",
        );
    } catch (e) {
      if ((e as { code?: number }).code === 11000)
        throw new HttpError(
          409,
          "Content changed in another session. Reload before saving.",
        );
      throw e;
    }
    // Publish immediately: drop the shared content and the cached pages.
    invalidateContentCache();
    revalidatePath("/", "layout");
    return Response.json({ revision: revision + 1 });
  } catch (e) {
    return errorResponse(e);
  }
}
