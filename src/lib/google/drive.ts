import "server-only";
import { Readable } from "node:stream";
import { drive as driveApi, type drive_v3 } from "@googleapis/drive";
import { env, googleAuth } from "./auth";

/**
 * Report photos go to GOOGLE_DRIVE_IMAGES_FOLDER_ID, PDF forms to GOOGLE_DRIVE_FORMS_FOLDER_ID.
 * Files stay private: the app serves them through /api/fail/[id] after checking the session.
 *
 * Uploads (folders in a personal My Drive): a Service Account has no storage quota there, so
 * files are sent to the folder owner's Apps Script web app (apps-script/Code.gs, "Execute as:
 * Me"), protected by APPS_SCRIPT_UPLOAD_SECRET. Nothing expires.
 * Without APPS_SCRIPT_UPLOAD_URL (folders in a Shared Drive) the Service Account uploads directly.
 * Reads always use the Service Account (Viewer on both folders is enough; reading needs no quota).
 */
export type DriveFolder = "gambar" | "borang";

let api: drive_v3.Drive | null = null;
const client = () => (api ??= driveApi({ version: "v3", auth: googleAuth() }));

export function folderId(folder: DriveFolder): string {
  return folder === "gambar" ? env("GOOGLE_DRIVE_IMAGES_FOLDER_ID") : env("GOOGLE_DRIVE_FORMS_FOLDER_ID");
}

/** Calls the Apps Script web app. It answers with JSON (after Google's redirect to its echo URL). */
export async function callAppsScript<T extends object>(body: object): Promise<T> {
  const res = await fetch(env("APPS_SCRIPT_UPLOAD_URL"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, secret: env("APPS_SCRIPT_UPLOAD_SECRET") }),
    redirect: "follow",
  });
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(`Apps Script tidak memberi respons yang sah (${res.status}).`);
  if (data.error) throw new Error(data.error);
  return data;
}

export async function uploadFile(folder: DriveFolder, name: string, mimeType: string, bytes: Buffer): Promise<string> {
  if (process.env.APPS_SCRIPT_UPLOAD_URL) {
    const { id } = await callAppsScript<{ id: string }>({ jenis: folder, name, mimeType, data: bytes.toString("base64") });
    if (!id) throw new Error("Muat naik ke Google Drive gagal.");
    return id;
  }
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
