import {
  requireAdmin,
  errorResponse,
  checkOrigin,
  HttpError,
} from "@/lib/auth";
import { bucket } from "@/lib/db";
import sharp from "sharp";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await requireAdmin(req);
    if (Number(req.headers.get("content-length")) > 6 * 1024 * 1024)
      throw new HttpError(413, "Maximum upload size is 5 MB.");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size > 5 * 1024 * 1024)
      throw new HttpError(400, "Choose an image up to 5 MB.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      throw new HttpError(400, "Use JPEG, PNG, or WebP.");
    let bytes;
    try {
      bytes = await sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 40000000,
      })
        .rotate()
        .resize({ width: 1800, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      throw new HttpError(400, "This file is not a valid image.");
    }
    const stream = (await bucket()).openUploadStream("campus.webp", {
      metadata: { contentType: "image/webp" },
    });
    await new Promise<void>((resolve, reject) => {
      stream.on("finish", resolve).on("error", reject);
      stream.end(bytes);
    });
    return Response.json({ url: `/api/images/${stream.id.toHexString()}` });
  } catch (e) {
    return errorResponse(e);
  }
}
