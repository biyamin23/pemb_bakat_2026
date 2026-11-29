import "server-only";
import { isPenasihat, isPengesah, isPenyelaras, roleHas, roleKategori } from "../permissions";
import { repository } from "../repositories";
import { ROLES, TABLE_KEYS, type TableMap, type TableName, type UserRole } from "../types";
import type { Actor } from "../workflow";
import { ApiError } from "./context";

/**
 * Server-side rules for /api/data. Reads are filtered by the verified active role; generic
 * writes are allowed only for master data. Reports, plans, members and attendance change
 * only through /api/actions, which runs workflow.ts with its own checks.
 */

type Row = Record<string, unknown>;
type ActorWithRoles = Actor & { assignments: UserRole[] };

const forbid = (message = "Peranan anda tidak dibenarkan melakukan tindakan ini.") => {
  throw new ApiError(403, message);
};

export function assertTable(name: string): TableName {
  if (!(name in TABLE_KEYS)) throw new ApiError(404, "Jadual tidak dijumpai.");
  return name as TableName;
}

/** Rows of `table` the actor may read. */
export async function readable<T extends TableName>(actor: ActorWithRoles, table: T, rows: TableMap[T][]): Promise<TableMap[T][]> {
  const { role, user } = actor;
  const kategori = roleKategori(role);
  const canSeeAllReports = isPengesah(role) || role === "SUPER_ADMIN";
  const reportVisible = (l: TableMap["Laporan_Pertemuan"]) =>
    canSeeAllReports || (isPenasihat(role) && l.unit_id === actor.unitId) || (isPenyelaras(role) && l.kategori === kategori);

  switch (table) {
    case "Audit_Logs":
      return roleHas(role, "audit:view") ? rows : [];
    case "Notifikasi":
      return rows.filter((r) => {
        const n = r as TableMap["Notifikasi"];
        return n.kepada_user_id === user.user_id || n.dari_user_id === user.user_id;
      });
    case "Laporan_Pertemuan":
      return rows.filter((r) => reportVisible(r as TableMap["Laporan_Pertemuan"]));
    case "Kehadiran": {
      const visible = new Set((await repository.list("Laporan_Pertemuan", reportVisible)).map((l) => l.laporan_id));
      return rows.filter((r) => visible.has((r as TableMap["Kehadiran"]).laporan_id));
    }
    case "Users":
      // Emails only for administrators.
      return roleHas(role, "users:manage") || roleHas(role, "unit:manage")
        ? rows
        : rows.map((r) => ({ ...r, email: "" }) as TableMap[T]);
    default:
      return rows;
  }
}

const MASTER: Partial<Record<TableName, Parameters<typeof roleHas>[1]>> = {
  Unit_Koku: "unit:manage",
  Pelajar: "pelajar:manage",
  Pengumuman: "maklumat:manage",
  Takwim_Koku: "maklumat:manage",
  Muat_Turun: "muat_turun:manage",
};

/**
 * Checks a generic write and returns the row to store (server-set fields applied).
 * `before` is the stored row for update/remove; `after` is the merged result for create/update.
 */
export async function authorizeWrite(
  actor: ActorWithRoles,
  table: TableName,
  op: "create" | "update" | "remove",
  before: Row | null,
  after: Row | null,
): Promise<Row | null> {
  const { role, user } = actor;

  if (table in MASTER) {
    if (!roleHas(role, MASTER[table]!)) forbid();
    if (table === "Pengumuman" && op === "create") return { ...after, dibuat_oleh: user.user_id };
    return after;
  }

  switch (table) {
    case "Users":
      if (!roleHas(role, "users:manage")) forbid();
      if (op !== "create" && before?.user_id === user.user_id && (op === "remove" || after?.aktif === false)) {
        forbid("Anda tidak boleh menyahaktif atau memadam akaun sendiri.");
      }
      if (op === "remove") {
        const id = String(before?.user_id);
        const linked = await Promise.all([
          repository.list("Laporan_Pertemuan", (l) => [l.disediakan_oleh, l.disemak_oleh, l.disahkan_oleh].includes(id)),
          repository.list("Ahli_Unit", (a) => a.didaftar_oleh === id),
          repository.list("Rancangan_Tahunan", (r) => r.disahkan_oleh === id),
          repository.list("Pengumuman", (p) => p.dibuat_oleh === id),
          repository.list("Notifikasi", (n) => n.kepada_user_id === id || n.dari_user_id === id),
          repository.list("User_Roles", (r) => r.user_id === id),
        ]);
        if (linked.some((rows) => rows.length > 0)) forbid("Pengguna ini mempunyai rekod berkaitan atau peranan; nyahaktifkan sahaja.");
      }
      return after;

    case "User_Roles": {
      const roleOf = (r: Row | null) => (r ? String(r.role) : "");
      if (after && !(ROLES as readonly string[]).includes(roleOf(after))) throw new ApiError(400, "Peranan tidak sah.");
      if (roleHas(role, "users:manage")) return after;
      // Admin may only assign or remove Penasihat roles.
      const touched = [roleOf(before), roleOf(after)].filter(Boolean);
      if (!roleHas(role, "penasihat:assign") || !touched.every((r) => r.startsWith("PENASIHAT_"))) forbid();
      return after;
    }

    case "Notifikasi": {
      // Users may only mark their own notifications as read.
      if (op !== "update" || before?.kepada_user_id !== user.user_id) forbid();
      return { ...before, dibaca: Boolean(after?.dibaca) };
    }

    case "Audit_Logs":
      if (op !== "create") forbid("Log audit tidak boleh diubah.");
      // Identity and time come from the session, never from the browser.
      return { ...after, user_id: user.user_id, no_gaji: user.no_gaji, masa: new Date().toISOString() };

    default:
      // Laporan_Pertemuan, Kehadiran, Rancangan_Tahunan, Ahli_Unit: only via /api/actions.
      return forbid("Gunakan aliran kerja aplikasi untuk mengubah rekod ini.");
  }
}
