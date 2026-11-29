/**
 * Write actions the UI calls. Same names and arguments as workflow.ts:
 * - mock mode: runs workflow.ts in the browser against mock data;
 * - sheets mode: POSTs only ids and inputs to /api/actions/[name]; the server rebuilds the
 *   actor from the session cookie and re-reads every record before running workflow.ts.
 */
import { IS_MOCK_PROVIDER } from "./repositories";
import { apiFetch, apiHeaders, clearReadCache } from "./repositories/httpRepository";
import type { AhliUnit, KategoriKoku, LaporanPertemuan, RancanganTahunan, UnitKoku, User } from "./types";
import type { CompressedPhoto } from "./utils/imageCompression";
import * as workflow from "./workflow";
import type { Actor, LaporanInput } from "./workflow";

async function call<T>(name: string, args: object): Promise<T> {
  try {
    return await apiFetch<T>(`/api/actions/${name}`, { method: "POST", body: JSON.stringify(args) });
  } finally {
    clearReadCache();
  }
}

export function registerAhli(actor: Actor, unit: UnitKoku, noMaktab: string[]) {
  return IS_MOCK_PROVIDER
    ? workflow.registerAhli(actor, unit, noMaktab)
    : call<Awaited<ReturnType<typeof workflow.registerAhli>>>("registerAhli", { unitId: unit.unit_id, noMaktab });
}

export function updateJawatanAhli(actor: Actor, unit: UnitKoku, ahli: AhliUnit, jawatan: string): Promise<unknown> {
  return IS_MOCK_PROVIDER ? workflow.updateJawatanAhli(actor, unit, ahli, jawatan) : call("updateJawatanAhli", { ahliId: ahli.ahli_id, jawatan });
}

export function removeAhli(actor: Actor, unit: UnitKoku, ahli: AhliUnit): Promise<unknown> {
  return IS_MOCK_PROVIDER ? workflow.removeAhli(actor, unit, ahli) : call("removeAhli", { ahliId: ahli.ahli_id });
}

export function saveRancangan(actor: Actor, unit: UnitKoku, tahun: number, isi: string, submit: boolean): Promise<RancanganTahunan> {
  return IS_MOCK_PROVIDER
    ? workflow.saveRancangan(actor, unit, tahun, isi, submit)
    : call("saveRancangan", { unitId: unit.unit_id, tahun, isi, submit });
}

export function decideRancangan(actor: Actor, rt: RancanganTahunan, unit: UnitKoku, approve: boolean, ulasan = ""): Promise<unknown> {
  return IS_MOCK_PROVIDER ? workflow.decideRancangan(actor, rt, unit, approve, ulasan) : call("decideRancangan", { rtId: rt.rt_id, approve, ulasan });
}

export function saveLaporan(
  actor: Actor,
  unit: UnitKoku,
  existing: LaporanPertemuan | null,
  input: LaporanInput,
  submit: boolean,
): Promise<LaporanPertemuan> {
  return IS_MOCK_PROVIDER
    ? workflow.saveLaporan(actor, unit, existing, input, submit)
    : call("saveLaporan", { unitId: unit.unit_id, laporanId: existing?.laporan_id ?? null, input, submit });
}

export function reviewLaporan(
  actor: Actor,
  laporan: LaporanPertemuan,
  unitName: string,
  to: "DISEMAK" | "DISAHKAN" | "PERLU_PEMBETULAN",
  ulasan = "",
): Promise<unknown> {
  return IS_MOCK_PROVIDER
    ? workflow.reviewLaporan(actor, laporan, unitName, to, ulasan)
    : call("reviewLaporan", { laporanId: laporan.laporan_id, to, ulasan });
}

export function sendReminder(actor: Actor, penyelaras: User, kategori: KategoriKoku, count: number): Promise<unknown> {
  return IS_MOCK_PROVIDER
    ? workflow.sendReminder(actor, penyelaras, kategori, count)
    : call("sendReminder", { penyelarasId: penyelaras.user_id, kategori });
}

// ── Files ───────────────────────────────────────────────────────────────────

async function upload(jenis: "gambar" | "borang", file: Blob, name: string): Promise<{ id: string; url: string }> {
  const form = new FormData();
  form.set("jenis", jenis);
  form.set("file", file, name);
  const res = await fetch("/api/upload", { method: "POST", body: form, headers: apiHeaders(false) });
  const body = (await res.json().catch(() => null)) as { id: string; url: string; error?: string } | null;
  if (!res.ok || !body) throw new Error(body?.error ?? "Muat naik gagal.");
  return body;
}

/**
 * Stores a compressed report photo and returns the URL to save in gambar_urls.
 * Mock: the data URL itself. Sheets: uploaded to the Drive images folder (private, via /api/fail).
 */
export async function storePhoto(photo: CompressedPhoto): Promise<string> {
  if (IS_MOCK_PROVIDER) return photo.dataUrl;
  const blob = await (await fetch(photo.dataUrl)).blob();
  return (await upload("gambar", blob, photo.name.replace(/\.\w+$/, "") + ".jpg")).url;
}

/** Sheets mode only: uploads a PDF form to the Drive forms folder. */
export function uploadBorang(file: File): Promise<{ id: string; url: string }> {
  return upload("borang", file, file.name);
}
