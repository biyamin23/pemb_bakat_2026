import { uploadFile } from "@/lib/google/drive";
import { isPenasihat, roleHas } from "@/lib/permissions";
import { ApiError, handle, requireActor } from "@/lib/server/context";
import { todayIso } from "@/lib/utils/format";

const PHOTO_MAX = 410 * 1024; // photos are compressed to ≤ 400 KB in the browser
const PDF_MAX = 4 * 1024 * 1024; // under Vercel's 4.5 MB request limit

function startsWith(bytes: Buffer, signature: number[]): boolean {
  return signature.every((b, i) => bytes[i] === b);
}

/**
 * POST multipart { file, jenis: "gambar" | "borang" } → { id, url }.
 * gambar: report photo by a Penasihat (JPEG/PNG/WebP ≤ 400 KB) → images folder.
 * borang: PDF form by an Admin (≤ 4 MB) → forms folder.
 * The file type is checked from its bytes, not only its name.
 */
export function POST(request: Request) {
  return handle(async () => {
    const actor = await requireActor(request);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const jenis = form?.get("jenis");
    if (!(file instanceof File)) throw new ApiError(400, "Tiada fail dihantar.");
    const bytes = Buffer.from(await file.arrayBuffer());

    if (jenis === "gambar") {
      if (!isPenasihat(actor.role)) throw new ApiError(403, "Hanya Penasihat boleh memuat naik gambar laporan.");
      if (bytes.length > PHOTO_MAX) throw new ApiError(413, "Gambar melebihi 400 KB. Sila mampatkan semula.");
      const type = startsWith(bytes, [0xff, 0xd8, 0xff]) ? "image/jpeg"
        : startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]) ? "image/png"
        : startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) ? "image/webp"
        : null;
      if (!type) throw new ApiError(415, "Fail bukan gambar JPEG, PNG atau WebP.");
      const ext = type.split("/")[1].replace("jpeg", "jpg");
      const name = `laporan_${actor.unitId ?? "unit"}_${todayIso()}_${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const id = await uploadFile("gambar", name, type, bytes);
      return { id, url: `/api/fail/${id}` };
    }

    if (jenis === "borang") {
      if (!roleHas(actor.role, "muat_turun:manage")) throw new ApiError(403, "Hanya Admin boleh memuat naik borang.");
      if (bytes.length > PDF_MAX) throw new ApiError(413, "Fail PDF melebihi 4 MB.");
      if (!startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) throw new ApiError(415, "Fail bukan PDF.");
      const safeName = file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 100) || "borang.pdf";
      const id = await uploadFile("borang", safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`, "application/pdf", bytes);
      return { id, url: `/api/fail/${id}` };
    }

    throw new ApiError(400, "Jenis muat naik tidak sah.");
  });
}
