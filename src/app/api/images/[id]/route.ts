import { ObjectId } from "mongodb";
import { bucket } from "@/lib/db";
import { errorResponse } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!/^[a-f0-9]{24}$/.test(id))
      return new Response("Not found", { status: 404 });
    const b = await bucket();
    const file = await b.find({ _id: new ObjectId(id) }).next();
    if (!file) return new Response("Not found", { status: 404 });
    const chunks: Buffer[] = [];
    for await (const chunk of b.openDownloadStream(file._id))
      chunks.push(Buffer.from(chunk));
    return new Response(new Uint8Array(Buffer.concat(chunks)), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
