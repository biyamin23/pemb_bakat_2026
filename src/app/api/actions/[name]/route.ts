import { repository } from "@/lib/repositories";
import { ApiError, handle, requireActor } from "@/lib/server/context";
import type { KategoriKoku } from "@/lib/types";
import {
  decideRancangan,
  registerAhli,
  removeAhli,
  reviewLaporan,
  saveLaporan,
  saveRancangan,
  sendReminder,
  updateJawatanAhli,
  type Actor,
  type LaporanInput,
} from "@/lib/workflow";

/**
 * Workflow actions run on the server: the actor comes from the session cookie and the
 * verified role, and every record is re-read by id, so the browser cannot forge state.
 * Each workflow function re-checks permissions and writes Audit_Logs.
 */

type Args = Record<string, unknown>;

const str = (v: unknown, field: string): string => {
  if (typeof v !== "string" || !v) throw new ApiError(400, `Medan ${field} tidak sah.`);
  return v;
};

async function unit(id: unknown) {
  const found = await repository.get("Unit_Koku", str(id, "unitId"));
  if (!found) throw new ApiError(404, "Unit tidak dijumpai.");
  return found;
}

async function ahli(id: unknown) {
  const found = await repository.get("Ahli_Unit", str(id, "ahliId"));
  if (!found) throw new ApiError(404, "Ahli tidak dijumpai.");
  return found;
}

async function laporan(id: unknown) {
  const found = await repository.get("Laporan_Pertemuan", str(id, "laporanId"));
  if (!found) throw new ApiError(404, "Laporan tidak dijumpai.");
  return found;
}

function laporanInput(v: unknown): LaporanInput {
  const i = (v ?? {}) as Record<string, unknown>;
  const strings = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
  return {
    tarikh: String(i.tarikh ?? ""),
    bil_pertemuan: Number(i.bil_pertemuan),
    masa_mula: String(i.masa_mula ?? ""),
    masa_tamat: String(i.masa_tamat ?? ""),
    objektif: String(i.objektif ?? ""),
    aktiviti: String(i.aktiviti ?? ""),
    // Photos must be files the app uploaded to Drive, served through its own proxy.
    gambar_urls: strings(i.gambar_urls).filter((u) => u.startsWith("/api/fail/")),
    tidakHadir: strings(i.tidakHadir),
  };
}

const ACTIONS: Record<string, (actor: Actor, a: Args) => Promise<unknown>> = {
  async registerAhli(actor, a) {
    return registerAhli(actor, await unit(a.unitId), Array.isArray(a.noMaktab) ? a.noMaktab.map(String) : []);
  },
  async updateJawatanAhli(actor, a) {
    const row = await ahli(a.ahliId);
    return updateJawatanAhli(actor, await unit(row.unit_id), row, String(a.jawatan ?? ""));
  },
  async removeAhli(actor, a) {
    const row = await ahli(a.ahliId);
    return removeAhli(actor, await unit(row.unit_id), row);
  },
  async saveRancangan(actor, a) {
    return saveRancangan(actor, await unit(a.unitId), Number(a.tahun), String(a.isi ?? ""), a.submit === true);
  },
  async decideRancangan(actor, a) {
    const rt = await repository.get("Rancangan_Tahunan", str(a.rtId, "rtId"));
    if (!rt) throw new ApiError(404, "Rancangan Tahunan tidak dijumpai.");
    return decideRancangan(actor, rt, await unit(rt.unit_id), a.approve === true, String(a.ulasan ?? ""));
  },
  async saveLaporan(actor, a) {
    const existing = a.laporanId ? await laporan(a.laporanId) : null;
    return saveLaporan(actor, await unit(existing?.unit_id ?? a.unitId), existing, laporanInput(a.input), a.submit === true);
  },
  async reviewLaporan(actor, a) {
    const row = await laporan(a.laporanId);
    const to = a.to;
    if (to !== "DISEMAK" && to !== "DISAHKAN" && to !== "PERLU_PEMBETULAN") throw new ApiError(400, "Status tidak sah.");
    return reviewLaporan(actor, row, (await unit(row.unit_id)).nama_unit, to, String(a.ulasan ?? ""));
  },
  async sendReminder(actor, a) {
    const penyelaras = await repository.get("Users", str(a.penyelarasId, "penyelarasId"));
    if (!penyelaras) throw new ApiError(404, "Penyelaras tidak dijumpai.");
    const kategori = str(a.kategori, "kategori") as KategoriKoku;
    const count = (await repository.list("Laporan_Pertemuan", (l) => l.kategori === kategori && l.status === "DIHANTAR")).length;
    return sendReminder(actor, penyelaras, kategori, count);
  },
};

/** POST { ...args } — run one workflow action as the signed-in user. */
export function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  return handle(async () => {
    const run = ACTIONS[(await params).name];
    if (!run) throw new ApiError(404, "Tindakan tidak dijumpai.");
    const actor = await requireActor(request);
    const args = ((await request.json().catch(() => null)) ?? {}) as Args;
    return (await run(actor, args)) ?? { ok: true };
  });
}
