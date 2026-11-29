/**
 * Google Sheets layout: the header row of each tab, in order, and how each cell is stored.
 * Shared by the Sheets client (server) and scripts/init-sheets.ts. Holds no secrets.
 *
 * Cells are written RAW as text so a value starting with "=" is never run as a formula.
 * Kinds: "text" (string), "nullable" (string or null, stored as an empty cell),
 * "number", "optionalNumber" (empty cell = absent), "boolean" (TRUE/FALSE),
 * "list" (string array, one item per line in the cell), "optionalText" (empty = absent).
 */
import type { TableMap, TableName } from "./types";

export type CellKind = "text" | "nullable" | "number" | "optionalNumber" | "boolean" | "list" | "optionalText";

export const SHEET_COLUMNS: { [T in TableName]: Record<string, CellKind> } = ({
  Users: { user_id: "text", no_gaji: "text", nama: "text", email: "text", jawatan: "text", aktif: "boolean" },
  User_Roles: { assignment_id: "text", user_id: "text", role: "text", kategori_koku: "nullable", unit_id: "nullable" },
  Unit_Koku: { unit_id: "text", nama_unit: "text", kategori: "text", status: "text" },
  Pelajar: { no_maktab: "text", nama: "text", rumah_sukan: "text", tingkatan: "optionalNumber", kelas: "optionalText", aktif: "boolean" },
  Ahli_Unit: { ahli_id: "text", unit_id: "text", no_maktab: "text", jawatan_pelajar: "text", tarikh_daftar: "text", didaftar_oleh: "text" },
  Rancangan_Tahunan: {
    rt_id: "text",
    unit_id: "text",
    tahun: "number",
    isi_rancangan: "text",
    status: "text",
    disahkan_oleh: "nullable",
    tarikh_sah: "nullable",
    ulasan: "nullable",
  },
  Laporan_Pertemuan: {
    laporan_id: "text",
    unit_id: "text",
    kategori: "text",
    tarikh: "text",
    bil_pertemuan: "number",
    masa_mula: "text",
    masa_tamat: "text",
    objektif: "text",
    aktiviti: "text",
    gambar_urls: "list",
    disediakan_oleh: "text",
    jawatan_penyedia: "text",
    status: "text",
    disemak_oleh: "nullable",
    disahkan_oleh: "nullable",
    jawatan_pengesah: "nullable",
    ulasan: "nullable",
    tarikh_cipta: "text",
    tarikh_semak: "nullable",
    tarikh_sah: "nullable",
  },
  Kehadiran: { kehadiran_id: "text", laporan_id: "text", jumlah_ahli: "number", jumlah_hadir: "number", senarai_tidak_hadir_no_maktab: "list" },
  Pengumuman: { id: "text", tajuk: "text", kandungan: "text", tarikh: "text", dibuat_oleh: "text", aktif: "boolean" },
  Takwim_Koku: { id: "text", tarikh: "text", perkara: "text", kategori: "text", catatan: "text" },
  Muat_Turun: { id: "text", nama_borang: "text", kategori: "text", drive_file_id: "text", drive_url: "text", tarikh_muat_naik: "text" },
  Notifikasi: { notif_id: "text", kepada_user_id: "text", dari_user_id: "text", mesej: "text", dibaca: "boolean", tarikh: "text" },
  Audit_Logs: { log_id: "text", user_id: "nullable", no_gaji: "text", aksi: "text", modul: "text", butiran: "text", masa: "text" },
}) satisfies { [T in TableName]: Record<keyof TableMap[T] & string, CellKind> };

export function headersOf(table: TableName): string[] {
  return Object.keys(SHEET_COLUMNS[table]);
}

/** Cell text → typed value (undefined = leave the field out). */
export function parseCell(kind: CellKind, raw: unknown): unknown {
  const text = raw === undefined || raw === null ? "" : String(raw);
  switch (kind) {
    case "text":
      return text;
    case "nullable":
      return text === "" ? null : text;
    case "optionalText":
      return text === "" ? undefined : text;
    case "number":
      return Number(text) || 0;
    case "optionalNumber":
      return text === "" || Number.isNaN(Number(text)) ? undefined : Number(text);
    case "boolean":
      return text.toUpperCase() === "TRUE";
    case "list":
      return text === "" ? [] : text.split("\n").map((s) => s.trim()).filter(Boolean);
  }
}

/** Typed value → cell text. */
export function formatCell(kind: CellKind, value: unknown): string {
  if (value === undefined || value === null) return "";
  switch (kind) {
    case "boolean":
      return value ? "TRUE" : "FALSE";
    case "list":
      return Array.isArray(value) ? value.join("\n") : String(value);
    default:
      return String(value);
  }
}
