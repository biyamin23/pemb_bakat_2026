import { readAppFile } from "@/lib/google/drive";
import { ApiError, handle, requireUser } from "@/lib/server/context";

const INLINE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

/**
 * GET — streams a photo or PDF form from the app's Drive folders to a signed-in user.
 * Files stay private in Drive; ?download=1 asks the browser to save instead of open.
 */
export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser();
    const file = await readAppFile((await params).id);
    if (!file) throw new ApiError(404, "Fail tidak dijumpai.");
    const inline = INLINE_TYPES.has(file.mimeType) && !new URL(request.url).searchParams.has("download");
    const filename = encodeURIComponent(file.name);
    return new Response(file.body, {
      headers: {
        "content-type": INLINE_TYPES.has(file.mimeType) ? file.mimeType : "application/octet-stream",
        "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
        "cache-control": "private, max-age=3600",
        "x-content-type-options": "nosniff",
      },
    });
  });
}
