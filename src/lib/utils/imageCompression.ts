/**
 * Compresses report photos in the browser to at most 400 KB before they are stored.
 * The library is loaded on demand so it stays out of the main bundle.
 */
export const MAX_PHOTO_BYTES = 400 * 1024;

export interface CompressedPhoto {
  name: string;
  /** JPEG data URL (mock mode stores this; Phase 6 uploads the file to Drive instead). */
  dataUrl: string;
  bytes: number;
}

/** Shrinks one photo to JPEG ≤ 400 KB and max 1600 px on the long side. */
export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} bukan fail gambar.`);
  const { default: imageCompression } = await import("browser-image-compression");
  const compressed = await imageCompression(file, {
    maxSizeMB: (MAX_PHOTO_BYTES * 0.95) / (1024 * 1024),
    maxWidthOrHeight: 1600,
    fileType: "image/jpeg",
    initialQuality: 0.8,
    useWebWorker: true,
  });
  if (compressed.size > MAX_PHOTO_BYTES) throw new Error(`${file.name} tidak dapat dimampatkan bawah 400 KB.`);
  return {
    name: file.name,
    dataUrl: await imageCompression.getDataUrlFromFile(compressed),
    bytes: compressed.size,
  };
}
