import { ObjectId } from "mongodb";
import {
  requireAdmin,
  errorResponse,
  checkOrigin,
  HttpError,
} from "@/lib/auth";
import { database } from "@/lib/db";
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const data = await (
      await database()
    )
      .collection("enquiries")
      .find({})
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    return Response.json(data);
  } catch (e) {
    return errorResponse(e);
  }
}
export async function PATCH(req: Request) {
  try {
    checkOrigin(req);
    await requireAdmin(req);
    const { id, status } = (await req.json().catch(() => ({}))) as {
      id?: unknown;
      status?: unknown;
    };
    if (typeof id !== "string" || typeof status !== "string")
      throw new HttpError(400, "Invalid enquiry update.");
    if (
      !ObjectId.isValid(id) ||
      !["new", "contacted", "closed"].includes(status)
    )
      throw new HttpError(400, "Invalid enquiry update.");
    const result = await (
      await database()
    )
      .collection("enquiries")
      .updateOne(
        { _id: new ObjectId(id) },
        { $set: { status, updatedAt: new Date() } },
      );
    if (!result.matchedCount) throw new HttpError(404, "Enquiry not found.");
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
