import "server-only";
import { Readable } from "node:stream";
import { drive as driveApi, type drive_v3 } from "@googleapis/drive";
import { driveAuth, env } from "./auth";

/**
 * Report photos go to GOOGLE_DRIVE_IMAGES_FOLDER_ID, PDF forms to GOOGLE_DRIVE_FORMS_FOLDER_ID.
 * Files stay private: the app serves them through /api/fail/[id] after checking the session.
 * Auth: the folder owner's OAuth token for My Drive folders, or the Service Account for a
 * Shared Drive (see driveAuth and SETUP_GOOGLE.md). supportsAllDrives covers both.
 */
export type DriveFolder = "gambar" | "borang";

let api: drive_v3.Drive | null = null;
const client = () => (api ??= driveApi({ version: "v3", auth: driveAuth() }));

export function folderId(folder: DriveFolder): string {
  return folder === "gambar" ? env("GOOGLE_DRIVE_IMAGES_FOLDER_ID") : env("GOOGLE_DRIVE_FORMS_FOLDER_ID");
}

export async function uploadFile(folder: DriveFolder, name: string, mimeType: string, bytes: Buffer): Promise<string> {
  const res = await client().files.create({
    requestBody: { name, parents: [folderId(folder)], mimeType },
    media: { mimeType, body: Readable.from(bytes) },
    fields: "id",
    supportsAllDrives: true,
  });
  if (!res.data.id) throw new Error("Muat naik ke Google Drive gagal.");
  return res.data.id;
}

/**
 * Streams a file only if it sits directly in one of the app's two folders, so the proxy
 * can never expose other files the Service Account can reach (such as the Sheet itself).
 */
export async function readAppFile(id: string): Promise<{ name: string; mimeType: string; body: ReadableStream } | null> {
  if (!/^[\w-]{10,}$/.test(id)) return null;
  const allowed = new Set([folderId("gambar"), folderId("borang")]);
  let meta: drive_v3.Schema$File;
  try {
    meta = (await client().files.get({ fileId: id, fields: "name,mimeType,parents,trashed", supportsAllDrives: true })).data;
  } catch {
    return null;
  }
  if (meta.trashed || !meta.parents?.some((p) => allowed.has(p))) return null;
  const media = await client().files.get({ fileId: id, alt: "media", supportsAllDrives: true }, { responseType: "stream" });
  return {
    name: meta.name ?? id,
    mimeType: meta.mimeType ?? "application/octet-stream",
    body: Readable.toWeb(media.data as Readable) as ReadableStream,
  };
}
