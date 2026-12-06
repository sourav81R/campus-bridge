import { errorResponse } from "@/lib/auth";
import { imageBytes } from "@/lib/image-cache";
import { IMAGE_WIDTHS, type ImageWidth } from "@/lib/image-sizes";
export const runtime = "nodejs";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!/^[a-f0-9]{24}$/.test(id))
      return new Response("Not found", { status: 404 });
    // Only the fixed widths are produced, so the URL cannot be used to make
    // the server resize to arbitrary sizes. Anything else gets the original.
    const requested = Number(new URL(req.url).searchParams.get("w"));
    const width = (IMAGE_WIDTHS as readonly number[]).includes(requested)
      ? (requested as ImageWidth)
      : undefined;
    const bytes = await imageBytes(id, width);
    if (!bytes) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
