/**
 * Core koku workflow: members, Rancangan Tahunan, meeting reports, reviews and notifications.
 * UI-free and repository-only, so Phase 6 keeps these rules when it swaps the data provider.
 * Every function re-checks permissions; callers should also hide what a role cannot do.
 */
import { writeAudit } from "./audit";
import { canTransitionLaporan, isPenasihat, isPengesah, isPenyelaras, KATEGORI_LABELS, ROLE_LABELS, roleKategori } from "./permissions";
import { repository } from "./repositories";
import type {
  AhliUnit,
  KategoriKoku,
  LaporanPertemuan,
  RancanganTahunan,
  ReportStatus,
  Role,
  UnitKoku,
  User,
  UserRole,
} from "./types";
import { todayIso } from "./utils/format";

export const MAX_PHOTOS = 4;

/** The signed-in user acting through one role assignment. */
export interface Actor {
  user: User;
  role: Role;
  unitId: string | null;
}

export class WorkflowError extends Error {}

const fail = (message: string): never => {
  throw new WorkflowError(message);
};

// ── Notifications ───────────────────────────────────────────────────────────

/** Active users holding a matching role assignment. */
async function usersWhere(match: (r: UserRole) => boolean): Promise<string[]> {
  const [roles, users] = await Promise.all([repository.list("User_Roles", match), repository.list("Users", (u) => u.aktif)]);
  const active = new Set(users.map((u) => u.user_id));
  return [...new Set(roles.map((r) => r.user_id))].filter((id) => active.has(id));
}

const penyelarasOf = (k: KategoriKoku) => usersWhere((r) => isPenyelaras(r.role) && roleKategori(r.role) === k);
const pengesah = () => usersWhere((r) => isPengesah(r.role));
const penasihatOf = (unitId: string) => usersWhere((r) => isPenasihat(r.role) && r.unit_id === unitId);

/** Sends one in-app notification to each recipient except the sender. */
async function notify(recipients: string[], fromUserId: string, mesej: string): Promise<void> {
  const tarikh = new Date().toISOString();
  const rows = [...new Set(recipients)]
    .filter((to) => to !== fromUserId)
    .map((to) => ({ kepada_user_id: to, dari_user_id: fromUserId, mesej, dibaca: false, tarikh }));
  // One write for all recipients (Google Sheets allows ~60 requests a minute).
  if (rows.length > 0) await repository.createMany("Notifikasi", rows);
}

/** A Ketua Penyelaras reminder to one Penyelaras. One per pair per day, to avoid spam. */
export async function sendReminder(actor: Actor, penyelaras: User, kategori: KategoriKoku, count: number): Promise<void> {
  if (actor.role !== "KETUA_PENYELARAS") fail("Hanya Ketua Penyelaras boleh menghantar peringatan.");
  if (count < 1) fail("Tiada laporan menunggu semakan untuk kategori ini.");
  if (await reminderSentToday(actor.user.user_id, penyelaras.user_id)) fail("Peringatan sudah dihantar hari ini.");
  await notify(
    [penyelaras.user_id],
    actor.user.user_id,
    `Peringatan: ${count} laporan ${KATEGORI_LABELS[kategori]} masih menunggu semakan anda.`,
  );
  await writeAudit(actor.user, "HANTAR_PERINGATAN", "NOTIFIKASI", `Kepada ${penyelaras.nama} (${kategori}, ${count} laporan)`);
}

export async function reminderSentToday(fromUserId: string, toUserId: string): Promise<boolean> {
  const today = todayIso();
  const sent = await repository.list(
    "Notifikasi",
    (n) =>
      n.dari_user_id === fromUserId &&
      n.kepada_user_id === toUserId &&
      n.mesej.startsWith("Peringatan:") &&
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date(n.tarikh)) === today,
  );
  return sent.length > 0;
}

// ── Ahli unit ───────────────────────────────────────────────────────────────

/** Penasihat of that unit, or Penyelaras of its category. */
export function canManageAhli(actor: Actor, unit: UnitKoku): boolean {
  if (isPenasihat(actor.role)) return actor.unitId === unit.unit_id;
  return isPenyelaras(actor.role) && roleKategori(actor.role) === unit.kategori;
}

/**
 * Registers students into a unit. A student may join only one unit per category;
 * those already in another unit of the same category are skipped and reported.
 */
export async function registerAhli(
  actor: Actor,
  unit: UnitKoku,
  noMaktabList: string[],
): Promise<{ added: number; skipped: { no_maktab: string; unit: string }[] }> {
  if (!canManageAhli(actor, unit)) fail("Anda tidak boleh mendaftar ahli untuk unit ini.");
  const [units, ahli] = await Promise.all([
    repository.list("Unit_Koku", (u) => u.kategori === unit.kategori),
    repository.list("Ahli_Unit"),
  ]);
  const sameKategori = new Map(units.map((u) => [u.unit_id, u.nama_unit]));
  const pelajar = new Set((await repository.list("Pelajar", (p) => p.aktif)).map((p) => p.no_maktab));
  const skipped: { no_maktab: string; unit: string }[] = [];
  const rows = [];
  for (const noMaktab of new Set(noMaktabList)) {
    if (!pelajar.has(noMaktab)) {
      skipped.push({ no_maktab: noMaktab, unit: "(bukan pelajar aktif)" });
      continue;
    }
    const existing = ahli.find((a) => a.no_maktab === noMaktab && sameKategori.has(a.unit_id));
    if (existing) {
      skipped.push({ no_maktab: noMaktab, unit: sameKategori.get(existing.unit_id)! });
      continue;
    }
    rows.push({
      unit_id: unit.unit_id,
      no_maktab: noMaktab,
      jawatan_pelajar: "Ahli",
      tarikh_daftar: todayIso(),
      didaftar_oleh: actor.user.user_id,
    });
  }
  if (rows.length > 0) await repository.createMany("Ahli_Unit", rows);
  const added = rows.length;
  if (added > 0) await writeAudit(actor.user, "DAFTAR_AHLI", "AHLI", `${added} pelajar → ${unit.nama_unit}`);
  return { added, skipped };
}

export async function updateJawatanAhli(actor: Actor, unit: UnitKoku, ahli: AhliUnit, jawatan: string): Promise<void> {
  if (!canManageAhli(actor, unit)) fail("Anda tidak boleh mengubah ahli unit ini.");
  await repository.update("Ahli_Unit", ahli.ahli_id, { jawatan_pelajar: jawatan.trim() || "Ahli" });
  await writeAudit(actor.user, "KEMASKINI_AHLI", "AHLI", `${ahli.no_maktab} (${unit.nama_unit}) → ${jawatan.trim() || "Ahli"}`);
}

export async function removeAhli(actor: Actor, unit: UnitKoku, ahli: AhliUnit): Promise<void> {
  if (!canManageAhli(actor, unit)) fail("Anda tidak boleh membuang ahli unit ini.");
  await repository.remove("Ahli_Unit", ahli.ahli_id);
  await writeAudit(actor.user, "BUANG_AHLI", "AHLI", `${ahli.no_maktab} ✕ ${unit.nama_unit}`);
}

// ── Rancangan Tahunan ───────────────────────────────────────────────────────

export async function findRancangan(unitId: string, tahun: number): Promise<RancanganTahunan | null> {
  const [rt] = await repository.list("Rancangan_Tahunan", (r) => r.unit_id === unitId && r.tahun === tahun);
  return rt ?? null;
}

/** The unit's Rancangan Tahunan for that year is approved (the gate for submitting reports). */
export async function isRancanganApproved(unitId: string, tahun: number): Promise<boolean> {
  return (await findRancangan(unitId, tahun))?.status === "DISAHKAN";
}

/** Penasihat saves (or submits) their unit's plan. Only DRAF or PERLU_PEMBETULAN plans can change. */
export async function saveRancangan(
  actor: Actor,
  unit: UnitKoku,
  tahun: number,
  isi: string,
  submit: boolean,
): Promise<RancanganTahunan> {
  if (!isPenasihat(actor.role) || actor.unitId !== unit.unit_id) fail("Hanya Penasihat unit ini boleh mengisi Rancangan Tahunan.");
  if (submit && !isi.trim()) fail("Isi Rancangan Tahunan sebelum dihantar.");
  const existing = await findRancangan(unit.unit_id, tahun);
  if (existing && existing.status !== "DRAF" && existing.status !== "PERLU_PEMBETULAN") {
    fail("Rancangan Tahunan ini sudah dihantar dan tidak boleh diubah.");
  }

  const status = submit ? "DIHANTAR" : (existing?.status ?? "DRAF");
  const fields = { isi_rancangan: isi.trim(), status };
  const saved = existing
    ? await repository.update("Rancangan_Tahunan", existing.rt_id, fields)
    : await repository.create("Rancangan_Tahunan", {
        ...fields,
        unit_id: unit.unit_id,
        tahun,
        disahkan_oleh: null,
        tarikh_sah: null,
        ulasan: null,
      });

  if (submit) {
    await notify(
      [...(await penyelarasOf(unit.kategori)), ...(await pengesah())],
      actor.user.user_id,
      `Rancangan Tahunan ${tahun} ${unit.nama_unit} dihantar untuk pengesahan.`,
    );
  }
  await writeAudit(actor.user, submit ? "HANTAR_RT" : "SIMPAN_RT", "RANCANGAN_TAHUNAN", `${unit.nama_unit} ${tahun}`);
  return saved;
}

/** Penyelaras of the category, Ketua Penyelaras or TPPB may approve or return a plan in one step. */
export function canDecideRancangan(role: Role, kategori: KategoriKoku): boolean {
  return isPengesah(role) || (isPenyelaras(role) && roleKategori(role) === kategori);
}

export async function decideRancangan(
  actor: Actor,
  rt: RancanganTahunan,
  unit: UnitKoku,
  approve: boolean,
  ulasan = "",
): Promise<void> {
  if (!canDecideRancangan(actor.role, unit.kategori)) fail("Anda tidak boleh mengesahkan Rancangan Tahunan ini.");
  if (rt.status !== "DIHANTAR") fail("Hanya Rancangan Tahunan berstatus Dihantar boleh disahkan atau dipulangkan.");
  if (!approve && !ulasan.trim()) fail("Ulasan wajib diisi apabila memulangkan.");

  await repository.update(
    "Rancangan_Tahunan",
    rt.rt_id,
    approve
      ? { status: "DISAHKAN", disahkan_oleh: actor.user.user_id, tarikh_sah: todayIso(), ulasan: null }
      : { status: "PERLU_PEMBETULAN", ulasan: ulasan.trim() },
  );
  await notify(
    await penasihatOf(unit.unit_id),
    actor.user.user_id,
    approve
      ? `Rancangan Tahunan ${rt.tahun} ${unit.nama_unit} telah disahkan. Laporan Pertemuan kini dibuka.`
      : `Rancangan Tahunan ${rt.tahun} ${unit.nama_unit} dipulangkan untuk pembetulan: ${ulasan.trim()}`,
  );
  await writeAudit(actor.user, approve ? "SAHKAN_RT" : "PULANGKAN_RT", "RANCANGAN_TAHUNAN", `${unit.nama_unit} ${rt.tahun}`);
}

// ── Laporan Pertemuan ───────────────────────────────────────────────────────

export interface LaporanInput {
  tarikh: string;
  bil_pertemuan: number;
  masa_mula: string;
  masa_tamat: string;
  objektif: string;
  aktiviti: string;
  gambar_urls: string[];
  /** No Maktab of members marked absent; everyone else is present. */
  tidakHadir: string[];
}

/** Field problems that block submitting (drafts only need a date). Keys match form fields. */
export function validateLaporan(input: LaporanInput, submit: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (!input.tarikh) e.tarikh = "Tarikh wajib diisi.";
  if (input.gambar_urls.length > MAX_PHOTOS) e.gambar = `Maksimum ${MAX_PHOTOS} gambar.`;
  if (!submit) return e;
  if (!Number.isInteger(input.bil_pertemuan) || input.bil_pertemuan < 1) e.bil_pertemuan = "Bil. pertemuan mesti 1 atau lebih.";
  if (!input.masa_mula) e.masa_mula = "Masa mula wajib diisi.";
  if (!input.masa_tamat) e.masa_tamat = "Masa tamat wajib diisi.";
  else if (input.masa_mula && input.masa_tamat <= input.masa_mula) e.masa_tamat = "Masa tamat mesti selepas masa mula.";
  if (!input.objektif.trim()) e.objektif = "Objektif wajib diisi.";
  if (!input.aktiviti.trim()) e.aktiviti = "Aktiviti wajib diisi.";
  return e;
}

/** Next meeting number for a unit: highest existing Bil. + 1. */
export async function nextBilPertemuan(unitId: string): Promise<number> {
  const laporan = await repository.list("Laporan_Pertemuan", (l) => l.unit_id === unitId);
  return laporan.reduce((max, l) => Math.max(max, l.bil_pertemuan), 0) + 1;
}

/** Penasihat of the report's unit may edit it while it is DRAF or PERLU_PEMBETULAN. */
export function canEditLaporan(actor: Actor, laporan: Pick<LaporanPertemuan, "unit_id" | "status">): boolean {
  return (
    isPenasihat(actor.role) &&
    actor.unitId === laporan.unit_id &&
    (laporan.status === "DRAF" || laporan.status === "PERLU_PEMBETULAN")
  );
}

/**
 * Creates or updates a report and its attendance row. With `submit`, the report must pass
 * validation and the unit's Rancangan Tahunan for that year must be approved.
 */
export async function saveLaporan(
  actor: Actor,
  unit: UnitKoku,
  existing: LaporanPertemuan | null,
  input: LaporanInput,
  submit: boolean,
): Promise<LaporanPertemuan> {
  if (!isPenasihat(actor.role) || actor.unitId !== unit.unit_id) fail("Hanya Penasihat unit ini boleh mengisi laporan.");
  if (existing && !canEditLaporan(actor, existing)) fail("Laporan ini tidak boleh diubah lagi.");
  const errors = validateLaporan(input, submit);
  if (Object.keys(errors).length > 0) fail(Object.values(errors)[0]);
  if (submit && !(await isRancanganApproved(unit.unit_id, Number(input.tarikh.slice(0, 4))))) {
    fail("Rancangan Tahunan unit belum disahkan. Laporan tidak boleh dihantar.");
  }

  const status: ReportStatus = submit ? "DIHANTAR" : (existing?.status ?? "DRAF");
  const fields = {
    tarikh: input.tarikh,
    bil_pertemuan: input.bil_pertemuan,
    masa_mula: input.masa_mula,
    masa_tamat: input.masa_tamat,
    objektif: input.objektif.trim(),
    aktiviti: input.aktiviti.trim(),
    gambar_urls: input.gambar_urls,
    status,
  };
  const saved = existing
    ? await repository.update("Laporan_Pertemuan", existing.laporan_id, fields)
    : await repository.create("Laporan_Pertemuan", {
        ...fields,
        unit_id: unit.unit_id,
        kategori: unit.kategori,
        disediakan_oleh: actor.user.user_id,
        jawatan_penyedia: `Guru Penasihat ${unit.nama_unit}`,
        disemak_oleh: null,
        disahkan_oleh: null,
        jawatan_pengesah: null,
        ulasan: null,
        tarikh_cipta: new Date().toISOString(),
        tarikh_semak: null,
        tarikh_sah: null,
      });

  // Attendance: every current member counts; only listed members are absent.
  const members = await repository.list("Ahli_Unit", (a) => a.unit_id === unit.unit_id);
  const memberIds = new Set(members.map((m) => m.no_maktab));
  const absent = input.tidakHadir.filter((id) => memberIds.has(id));
  const kehadiran = {
    jumlah_ahli: members.length,
    jumlah_hadir: members.length - absent.length,
    senarai_tidak_hadir_no_maktab: absent,
  };
  const [row] = await repository.list("Kehadiran", (k) => k.laporan_id === saved.laporan_id);
  if (row) await repository.update("Kehadiran", row.kehadiran_id, kehadiran);
  else await repository.create("Kehadiran", { ...kehadiran, laporan_id: saved.laporan_id });

  if (submit) {
    await notify(
      await penyelarasOf(unit.kategori),
      actor.user.user_id,
      `Laporan Pertemuan Bil. ${saved.bil_pertemuan} ${unit.nama_unit} dihantar untuk semakan.`,
    );
  }
  await writeAudit(
    actor.user,
    submit ? "HANTAR_LAPORAN" : "SIMPAN_LAPORAN",
    "LAPORAN",
    `Bil. ${saved.bil_pertemuan} ${unit.nama_unit} (${saved.laporan_id})`,
  );
  return saved;
}

/** Who may open a report: its unit's Penasihat, the category's Penyelaras, Ketua Penyelaras, TPPB, Super Admin. */
export function canViewLaporan(actor: Actor, laporan: Pick<LaporanPertemuan, "unit_id" | "kategori">): boolean {
  if (isPenasihat(actor.role)) return actor.unitId === laporan.unit_id;
  if (isPenyelaras(actor.role)) return roleKategori(actor.role) === laporan.kategori;
  return isPengesah(actor.role) || actor.role === "SUPER_ADMIN";
}

/** Review actions the actor may take on this report right now. */
export function reviewActions(actor: Actor, laporan: LaporanPertemuan): ("DISEMAK" | "DISAHKAN" | "PERLU_PEMBETULAN")[] {
  return (["DISEMAK", "DISAHKAN", "PERLU_PEMBETULAN"] as const).filter((to) =>
    canTransitionLaporan(actor.role, laporan.kategori, laporan.status, to),
  );
}

/** Penyelaras checks (DISEMAK), Ketua Penyelaras/TPPB approves (DISAHKAN); either may return it. */
export async function reviewLaporan(
  actor: Actor,
  laporan: LaporanPertemuan,
  unitName: string,
  to: "DISEMAK" | "DISAHKAN" | "PERLU_PEMBETULAN",
  ulasan = "",
): Promise<void> {
  if (!canTransitionLaporan(actor.role, laporan.kategori, laporan.status, to)) fail("Tindakan ini tidak dibenarkan untuk peranan anda.");
  if (to === "PERLU_PEMBETULAN" && !ulasan.trim()) fail("Ulasan wajib diisi apabila memulangkan laporan.");

  const label = `Laporan Pertemuan Bil. ${laporan.bil_pertemuan} ${unitName}`;
  const uid = actor.user.user_id;
  if (to === "DISEMAK") {
    await repository.update("Laporan_Pertemuan", laporan.laporan_id, {
      status: to,
      disemak_oleh: uid,
      tarikh_semak: new Date().toISOString(),
    });
    await notify(await pengesah(), uid, `${label} telah disemak dan menunggu pengesahan.`);
  } else if (to === "DISAHKAN") {
    await repository.update("Laporan_Pertemuan", laporan.laporan_id, {
      status: to,
      disahkan_oleh: uid,
      jawatan_pengesah: actor.user.jawatan || ROLE_LABELS[actor.role],
      tarikh_sah: new Date().toISOString(),
    });
    await notify(await penasihatOf(laporan.unit_id), uid, `${label} telah disahkan.`);
  } else {
    await repository.update("Laporan_Pertemuan", laporan.laporan_id, { status: to, ulasan: ulasan.trim() });
    await notify(await penasihatOf(laporan.unit_id), uid, `${label} dipulangkan untuk pembetulan: ${ulasan.trim()}`);
  }
  const aksi = { DISEMAK: "SEMAK_LAPORAN", DISAHKAN: "SAHKAN_LAPORAN", PERLU_PEMBETULAN: "PULANGKAN_LAPORAN" }[to];
  await writeAudit(actor.user, aksi, "LAPORAN", `${label} (${laporan.laporan_id})${ulasan.trim() ? ` — ${ulasan.trim()}` : ""}`);
}
