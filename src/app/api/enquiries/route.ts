import { createHash } from "crypto";
import { ensureIndexes } from "@/lib/db";
import { enquirySchema } from "@/lib/schema";
import { getContent } from "@/lib/content";
import { checkOrigin, errorResponse, HttpError } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const raw = await req.text();
    if (raw.length > 10000) throw new HttpError(413, "Enquiry is too large.");
    let json;
    try {
      json = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "Invalid request.");
    }
    const result = enquirySchema.safeParse(json);
    if (!result.success)
      throw new HttpError(
        400,
        "Please check your contact details, college, message, and consent.",
      );
    const { website, turnstileToken, ...data } = result.data;
    // The interested college is required and must be one we list.
    const { content } = await getContent();
    if (!content.colleges.some((college) => college.id === data.college))
      throw new HttpError(400, "Please choose a college from the list.");
    if (process.env.TURNSTILE_SECRET_KEY) {
      const verification = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          signal: AbortSignal.timeout(8000),
          body: new URLSearchParams({
            secret: process.env.TURNSTILE_SECRET_KEY,
            response: turnstileToken || "",
          }),
        },
      ).then((r) => r.json());
      if (!verification.success)
        throw new HttpError(400, "Please complete the security check.");
    }
    const db = await ensureIndexes();
    const limits = db.collection("rateLimits");
    const window = Math.floor(Date.now() / 3600000);
    const key = createHash("sha256")
      .update(`${data.email.toLowerCase()}:${window}`)
      .digest("hex");
    const count = await limits.findOneAndUpdate(
      { key },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date(Date.now() + 7200000) },
      },
      { upsert: true, returnDocument: "after" },
    );
    if ((count?.count ?? 0) > 5)
      throw new HttpError(
        429,
        "Too many enquiries. Please try again in an hour.",
      );
    const inserted = await db
      .collection("enquiries")
      .insertOne({ ...data, status: "new", createdAt: new Date() });
    return Response.json(
      { id: inserted.insertedId.toHexString() },
      { status: 201 },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
