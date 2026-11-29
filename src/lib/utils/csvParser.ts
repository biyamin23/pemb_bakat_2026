/**
 * Reads student CSV/Excel files in the browser and builds the import template.
 * SheetJS is loaded on demand so it stays out of the main bundle.
 */
import type { Pelajar } from "../types";

export const TEMPLATE_HEADERS = ["no_maktab", "nama", "rumah_sukan", "tingkatan", "kelas"] as const;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 2000;

export type ImportStatus = "baru" | "duplikat_data" | "duplikat_fail" | "tidak_sah";

export interface ImportRow {
  /** 1-based row number in the file, counting the header as row 1. */
  baris: number;
  pelajar: Omit<Pelajar, "aktif">;
  status: ImportStatus;
  masalah: string[];
}

export type ParseResult = { ok: true; rows: ImportRow[] } | { ok: false; error: string };

/** Header text to column key: "No Maktab" / "no-maktab" / "NO_MAKTAB" → "no_maktab". */
function headerKey(header: string): string {
  return header.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

/** No Maktab is compared without spaces and in upper case. */
export function normalizeNoMaktab(value: string): string {
  return value.replace(/\s+/g, "").toUpperCase();
}

function cell(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return value === undefined || value === null ? "" : String(value).trim();
}

/**
 * Parses the first sheet of a .csv/.xlsx/.xls file and validates every row against
 * the existing No Maktab list. Rows are never saved here.
 */
export async function parseStudentFile(file: File, existingNoMaktab: ReadonlySet<string>): Promise<ParseResult> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: "Fail melebihi 2 MB. Sila pecahkan kepada beberapa fail." };

  const XLSX = await import("xlsx");
  let records: Record<string, unknown>[];
  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) return { ok: false, error: "Fail tidak mengandungi sebarang helaian." };
    const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });
    records = raw.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [headerKey(k), v])));
  } catch {
    return { ok: false, error: "Fail tidak dapat dibaca. Pastikan format .csv atau .xlsx yang sah." };
  }

  if (records.length === 0) return { ok: false, error: "Fail kosong. Sila gunakan templat yang disediakan." };
  if (records.length > MAX_ROWS) return { ok: false, error: `Maksimum ${MAX_ROWS} baris bagi setiap import.` };
  const headers = Object.keys(records[0]);
  const missing = ["no_maktab", "nama"].filter((h) => !headers.includes(h));
  if (missing.length > 0) return { ok: false, error: `Lajur wajib tiada: ${missing.join(", ")}. Sila gunakan templat.` };

  const seenInFile = new Set<string>();
  const rows = records.map((record, index): ImportRow => {
    const masalah: string[] = [];
    const noMaktab = normalizeNoMaktab(cell(record, "no_maktab"));
    const nama = cell(record, "nama");
    const tingkatanText = cell(record, "tingkatan");
    const tingkatan = tingkatanText ? Number(tingkatanText) : undefined;
    const kelas = cell(record, "kelas");

    if (!noMaktab) masalah.push("no_maktab kosong");
    if (!nama) masalah.push("nama kosong");
    if (tingkatan !== undefined && !(Number.isInteger(tingkatan) && tingkatan >= 1 && tingkatan <= 5)) {
      masalah.push("tingkatan mesti 1–5");
    }

    let status: ImportStatus = "baru";
    if (masalah.length > 0) status = "tidak_sah";
    else if (existingNoMaktab.has(noMaktab)) {
      status = "duplikat_data";
      masalah.push("no_maktab sudah wujud dalam data");
    } else if (seenInFile.has(noMaktab)) {
      status = "duplikat_fail";
      masalah.push("no_maktab berulang dalam fail");
    }
    if (noMaktab) seenInFile.add(noMaktab);

    return {
      baris: index + 2,
      pelajar: {
        no_maktab: noMaktab,
        nama,
        rumah_sukan: cell(record, "rumah_sukan"),
        ...(tingkatan !== undefined && Number.isInteger(tingkatan) ? { tingkatan } : {}),
        ...(kelas ? { kelas } : {}),
      },
      status,
      masalah,
    };
  });

  return { ok: true, rows };
}

/** Downloads the import template with headers and one example row. */
export async function downloadStudentTemplate(format: "xlsx" | "csv"): Promise<void> {
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet([[...TEMPLATE_HEADERS], ["M26010", "Nama Pelajar Contoh", "Hang Tuah", 2, "2 Bestari"]]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Pelajar");
  XLSX.writeFile(workbook, `templat_import_pelajar.${format}`, { bookType: format });
}
