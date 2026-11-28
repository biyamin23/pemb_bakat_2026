import type { KategoriKoku, ReportStatus, Role, UserRole } from "./types";

/** Malay display labels for each role. */
export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  TPPB: "TPPB",
  KETUA_PENYELARAS: "Ketua Penyelaras",
  PENYELARAS_BB: "Penyelaras Badan Beruniform",
  PENYELARAS_KP: "Penyelaras Kelab & Persatuan",
  PENYELARAS_SP: "Penyelaras Sukan & Permainan",
  PENYELARAS_SKP: "Penyelaras SKP",
  PENASIHAT_BB: "Penasihat Badan Beruniform",
  PENASIHAT_KP: "Penasihat Kelab & Persatuan",
  PENASIHAT_SP: "Penasihat Sukan & Permainan",
  PENASIHAT_SKP: "Penasihat SKP",
};

export const KATEGORI_LABELS: Record<KategoriKoku, string> = {
  BB: "Badan Beruniform",
  KP: "Kelab & Persatuan",
  SP: "Sukan & Permainan",
  SKP: "Sekretariat Kepimpinan Pelajar",
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  DRAF: "Draf",
  DIHANTAR: "Dihantar",
  DISEMAK: "Disemak",
  DISAHKAN: "Disahkan",
  PERLU_PEMBETULAN: "Perlu Pembetulan",
};

export type Permission =
  // Super Admin
  | "users:manage"
  | "audit:view"
  | "laporan:manage"
  // Admin
  | "unit:manage"
  | "penasihat:assign"
  | "pelajar:manage"
  | "pelajar:import"
  | "maklumat:manage"
  | "muat_turun:manage"
  // Pengesah (TPPB / Ketua Penyelaras)
  | "laporan:confirm"
  | "notifikasi:remind"
  // Penyelaras
  | "laporan:review"
  // Penyelaras & Penasihat
  | "ahli:register"
  // Penasihat
  | "rancangan:fill"
  | "laporan:fill"
  // Everyone
  | "maklumat:view"
  | "muat_turun:view";

const COMMON: Permission[] = ["maklumat:view", "muat_turun:view"];
const PENYELARAS: Permission[] = [...COMMON, "laporan:review", "ahli:register"];
const PENASIHAT: Permission[] = [...COMMON, "rancangan:fill", "laporan:fill", "ahli:register"];

/** Permission matrix for the 12 roles (EXECUTION_PLAN_MRSM.md Section 1). */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: [...COMMON, "users:manage", "audit:view", "laporan:manage"],
  ADMIN: [
    ...COMMON,
    "unit:manage",
    "penasihat:assign",
    "pelajar:manage",
    "pelajar:import",
    "maklumat:manage",
    "muat_turun:manage",
  ],
  TPPB: [...COMMON, "laporan:confirm"],
  KETUA_PENYELARAS: [...COMMON, "laporan:confirm", "notifikasi:remind"],
  PENYELARAS_BB: PENYELARAS,
  PENYELARAS_KP: PENYELARAS,
  PENYELARAS_SP: PENYELARAS,
  PENYELARAS_SKP: PENYELARAS,
  PENASIHAT_BB: PENASIHAT,
  PENASIHAT_KP: PENASIHAT,
  PENASIHAT_SP: PENASIHAT,
  PENASIHAT_SKP: PENASIHAT,
};

/** True when the given role grants the permission. */
export function roleHas(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** True when any of a multi-role user's roles grants the permission. */
export function hasPermission(roles: readonly Role[], permission: Permission): boolean {
  return roles.some((role) => roleHas(role, permission));
}

/** Distinct roles held by a user, from their User_Roles rows. */
export function rolesOf(assignments: readonly UserRole[]): Role[] {
  return [...new Set(assignments.map((a) => a.role))];
}

/** The koku category a Penyelaras/Penasihat role is tied to, or null for school-wide roles. */
export function roleKategori(role: Role): KategoriKoku | null {
  const match = /^(?:PENYELARAS|PENASIHAT)_(BB|KP|SP|SKP)$/.exec(role);
  return match ? (match[1] as KategoriKoku) : null;
}

export function isPenasihat(role: Role): boolean {
  return role.startsWith("PENASIHAT_");
}

export function isPenyelaras(role: Role): boolean {
  return role.startsWith("PENYELARAS_");
}

/** TPPB and Ketua Penyelaras both give final approval. */
export function isPengesah(role: Role): boolean {
  return role === "TPPB" || role === "KETUA_PENYELARAS";
}

/**
 * Report status flow: DRAF → DIHANTAR (Penasihat) → DISEMAK (Penyelaras of that category)
 * → DISAHKAN (Ketua Penyelaras or TPPB). Any reviewer can return it as PERLU_PEMBETULAN;
 * the Penasihat then resubmits it as DIHANTAR.
 *
 * Checks the role and category only. Unit ownership and the Rancangan Tahunan gate
 * are checked by the caller, which has the data.
 */
export function canTransitionLaporan(
  role: Role,
  kategori: KategoriKoku,
  from: ReportStatus,
  to: ReportStatus,
): boolean {
  const sameKategori = roleKategori(role) === kategori;

  if (isPenasihat(role)) {
    return sameKategori && to === "DIHANTAR" && (from === "DRAF" || from === "PERLU_PEMBETULAN");
  }
  if (isPenyelaras(role)) {
    return sameKategori && from === "DIHANTAR" && (to === "DISEMAK" || to === "PERLU_PEMBETULAN");
  }
  if (isPengesah(role)) {
    return from === "DISEMAK" && (to === "DISAHKAN" || to === "PERLU_PEMBETULAN");
  }
  return false;
}
