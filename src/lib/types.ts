/**
 * Data contracts for the 13 Google Sheets tabs (EXECUTION_PLAN_MRSM.md Section 4).
 * Field names match the sheet headers exactly. Dates and times are ISO 8601 strings.
 * List-like columns (gambar_urls, senarai_tidak_hadir_no_maktab) are arrays here;
 * sheetsRepository (Phase 6) serialises them to and from a single cell.
 */

export const ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "TPPB",
  "KETUA_PENYELARAS",
  "PENYELARAS_BB",
  "PENYELARAS_KP",
  "PENYELARAS_SP",
  "PENYELARAS_SKP",
  "PENASIHAT_BB",
  "PENASIHAT_KP",
  "PENASIHAT_SP",
  "PENASIHAT_SKP",
] as const;
export type Role = (typeof ROLES)[number];

/** BB = Badan Beruniform, KP = Kelab & Persatuan, SP = Sukan & Permainan, SKP = Sekretariat Kepimpinan Pelajar */
export const KATEGORI_KOKU = ["BB", "KP", "SP", "SKP"] as const;
export type KategoriKoku = (typeof KATEGORI_KOKU)[number];

export const REPORT_STATUSES = [
  "DRAF",
  "DIHANTAR",
  "DISEMAK",
  "DISAHKAN",
  "PERLU_PEMBETULAN",
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Rancangan Tahunan has no Penyelaras review step of its own; it is submitted then approved or returned. */
export type RancanganStatus = "DRAF" | "DIHANTAR" | "DISAHKAN" | "PERLU_PEMBETULAN";

export type UnitStatus = "AKTIF" | "TIDAK_AKTIF";

/** Tab: Users */
export interface User {
  user_id: string;
  no_gaji: string;
  nama: string;
  email: string;
  jawatan: string;
  aktif: boolean;
}

/** Tab: User_Roles. One row per role a user holds; kategori/unit are set only when the role needs them. */
export interface UserRole {
  assignment_id: string;
  user_id: string;
  role: Role;
  kategori_koku: KategoriKoku | null;
  unit_id: string | null;
}

/** Tab: Unit_Koku */
export interface UnitKoku {
  unit_id: string;
  nama_unit: string;
  kategori: KategoriKoku;
  status: UnitStatus;
}

/** Tab: Pelajar. no_maktab is the primary key. */
export interface Pelajar {
  no_maktab: string;
  nama: string;
  rumah_sukan: string;
  tingkatan?: number;
  kelas?: string;
  aktif: boolean;
}

/** Tab: Ahli_Unit */
export interface AhliUnit {
  ahli_id: string;
  unit_id: string;
  no_maktab: string;
  jawatan_pelajar: string;
  tarikh_daftar: string;
  didaftar_oleh: string;
}

/** Tab: Rancangan_Tahunan */
export interface RancanganTahunan {
  rt_id: string;
  unit_id: string;
  tahun: number;
  isi_rancangan: string;
  status: RancanganStatus;
  disahkan_oleh: string | null;
  tarikh_sah: string | null;
  /** Reviewer's comment when returned as PERLU_PEMBETULAN. Added in Phase 4: the sheet needs this header too. */
  ulasan: string | null;
}

/** Tab: Laporan_Pertemuan */
export interface LaporanPertemuan {
  laporan_id: string;
  unit_id: string;
  kategori: KategoriKoku;
  tarikh: string;
  bil_pertemuan: number;
  masa_mula: string;
  masa_tamat: string;
  objektif: string;
  aktiviti: string;
  gambar_urls: string[];
  disediakan_oleh: string;
  jawatan_penyedia: string;
  status: ReportStatus;
  disemak_oleh: string | null;
  disahkan_oleh: string | null;
  jawatan_pengesah: string | null;
  ulasan: string | null;
  tarikh_cipta: string;
  /** When the Penyelaras marked it DISEMAK. Added in Phase 5: the sheet needs this header too. */
  tarikh_semak: string | null;
  /** When it was DISAHKAN. Added in Phase 5: the sheet needs this header too. */
  tarikh_sah: string | null;
}

/** Tab: Kehadiran */
export interface Kehadiran {
  kehadiran_id: string;
  laporan_id: string;
  jumlah_ahli: number;
  jumlah_hadir: number;
  senarai_tidak_hadir_no_maktab: string[];
}

/** Tab: Pengumuman */
export interface Pengumuman {
  id: string;
  tajuk: string;
  kandungan: string;
  tarikh: string;
  dibuat_oleh: string;
  aktif: boolean;
}

/** Tab: Takwim_Koku. kategori is a koku category or UMUM for school-wide events. */
export interface TakwimKoku {
  id: string;
  tarikh: string;
  perkara: string;
  kategori: KategoriKoku | "UMUM";
  catatan: string;
}

/** Tab: Muat_Turun */
export interface MuatTurun {
  id: string;
  nama_borang: string;
  kategori: KategoriKoku | "UMUM";
  drive_file_id: string;
  drive_url: string;
  tarikh_muat_naik: string;
}

/** Tab: Notifikasi */
export interface Notifikasi {
  notif_id: string;
  kepada_user_id: string;
  dari_user_id: string;
  mesej: string;
  dibaca: boolean;
  tarikh: string;
}

/** Tab: Audit_Logs */
export interface AuditLog {
  log_id: string;
  user_id: string | null;
  no_gaji: string;
  aksi: string;
  modul: string;
  butiran: string;
  masa: string;
}

/** Maps each sheet tab name to its row type. */
export interface TableMap {
  Users: User;
  User_Roles: UserRole;
  Unit_Koku: UnitKoku;
  Pelajar: Pelajar;
  Ahli_Unit: AhliUnit;
  Rancangan_Tahunan: RancanganTahunan;
  Laporan_Pertemuan: LaporanPertemuan;
  Kehadiran: Kehadiran;
  Pengumuman: Pengumuman;
  Takwim_Koku: TakwimKoku;
  Muat_Turun: MuatTurun;
  Notifikasi: Notifikasi;
  Audit_Logs: AuditLog;
}
export type TableName = keyof TableMap;

/** Primary-key column of each tab. */
export const TABLE_KEYS = {
  Users: "user_id",
  User_Roles: "assignment_id",
  Unit_Koku: "unit_id",
  Pelajar: "no_maktab",
  Ahli_Unit: "ahli_id",
  Rancangan_Tahunan: "rt_id",
  Laporan_Pertemuan: "laporan_id",
  Kehadiran: "kehadiran_id",
  Pengumuman: "id",
  Takwim_Koku: "id",
  Muat_Turun: "id",
  Notifikasi: "notif_id",
  Audit_Logs: "log_id",
} as const satisfies { [T in TableName]: keyof TableMap[T] };

export const TABLE_NAMES = Object.keys(TABLE_KEYS) as TableName[];
