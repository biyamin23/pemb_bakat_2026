"use client";

import { useState } from "react";
import { Pencil, Power, Trash2, UserPlus } from "lucide-react";
import { AdminFrame, SUPER_ADMIN_SECTIONS } from "@/components/admin/AdminFrame";
import { UserFormModal } from "@/components/admin/UserFormModal";
import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { writeAudit } from "@/lib/audit";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import type { User } from "@/lib/types";


async function load() {
  const [users, assignments, units] = await Promise.all([
    repository.list("Users"),
    repository.list("User_Roles"),
    repository.list("Unit_Koku"),
  ]);
  return { users: users.sort((a, b) => a.nama.localeCompare(b.nama, "ms")), assignments, units };
}

/** Number of records that point at this user; a user with any cannot be deleted. */
async function linkedRecords(userId: string): Promise<number> {
  const counts = await Promise.all([
    repository.list("Laporan_Pertemuan", (l) => [l.disediakan_oleh, l.disemak_oleh, l.disahkan_oleh].includes(userId)),
    repository.list("Ahli_Unit", (a) => a.didaftar_oleh === userId),
    repository.list("Rancangan_Tahunan", (r) => r.disahkan_oleh === userId),
    repository.list("Pengumuman", (p) => p.dibuat_oleh === userId),
    repository.list("Notifikasi", (n) => n.kepada_user_id === userId || n.dari_user_id === userId),
  ]);
  return counts.reduce((sum, rows) => sum + rows.length, 0);
}

type Pending = { kind: "toggle" | "delete"; user: User; linked?: number };

/** Super Admin · Pengguna: add, edit, deactivate or delete users and set their roles. */
export default function PenggunaPage() {
  const { user: actor } = useAuth();
  const { data, reload } = useAsyncData(load, []);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const users = (data?.users ?? []).filter(
    (u) => !q || u.nama.toLowerCase().includes(q) || u.no_gaji.toLowerCase().includes(q),
  );
  const unitNames = Object.fromEntries((data?.units ?? []).map((u) => [u.unit_id, u.nama_unit]));

  async function askDelete(user: User) {
    setPending({ kind: "delete", user, linked: await linkedRecords(user.user_id) });
  }

  async function confirmPending() {
    if (!pending || !actor) return;
    setBusy(true);
    try {
      const { user } = pending;
      if (pending.kind === "toggle") {
        await repository.update("Users", user.user_id, { aktif: !user.aktif });
        await writeAudit(actor, user.aktif ? "NYAHAKTIF_PENGGUNA" : "AKTIF_PENGGUNA", "PENGGUNA", `${user.nama} (${user.no_gaji})`);
      } else if (pending.linked === 0) {
        for (const a of data?.assignments.filter((a) => a.user_id === user.user_id) ?? []) {
          await repository.remove("User_Roles", a.assignment_id);
        }
        await repository.remove("Users", user.user_id);
        await writeAudit(actor, "PADAM_PENGGUNA", "PENGGUNA", `${user.nama} (${user.no_gaji})`);
      }
    } catch (e) {
      showError(e);
      setBusy(false);
      return;
    }
    setBusy(false);
    setPending(null);
    reload();
  }

  return (
    <AdminFrame permission="users:manage" sections={SUPER_ADMIN_SECTIONS}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <ClayInput label="Cari pengguna" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nama atau No Gaji" />
        </div>
        <ClayButton icon={<UserPlus aria-hidden className="size-5" />} onClick={() => setEditing("new")}>
          Tambah Pengguna
        </ClayButton>
      </div>
      <p role="status" className="text-sm text-muted">
        {data ? `${users.length} pengguna` : "Memuatkan…"}
      </p>

      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {users.map((u) => {
          const roles = data?.assignments.filter((a) => a.user_id === u.user_id) ?? [];
          const self = u.user_id === actor?.user_id;
          return (
            <li key={u.user_id}>
              <ClayCard className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold">{u.nama}</p>
                    <p className="text-sm text-muted">
                      <span className="font-mono">{u.no_gaji}</span>
                      {u.jawatan && ` · ${u.jawatan}`}
                    </p>
                  </div>
                  {u.aktif ? <ClayBadge tone="emerald">Aktif</ClayBadge> : <ClayBadge tone="gray">Tidak aktif</ClayBadge>}
                </div>
                <ul className="flex flex-wrap gap-1.5" aria-label="Peranan">
                  {roles.length === 0 && <li className="text-sm text-danger">Tiada peranan</li>}
                  {roles.map((a) => (
                    <li key={a.assignment_id}>
                      <ClayBadge tone="blue">{assignmentLabel(a, unitNames)}</ClayBadge>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto grid grid-cols-3 gap-2">
                  <ClayButton variant="secondary" onClick={() => setEditing(u)} icon={<Pencil aria-hidden className="size-4" />} aria-label={`Edit ${u.nama}`}>
                    Edit
                  </ClayButton>
                  <ClayButton
                    variant="secondary"
                    disabled={self}
                    onClick={() => setPending({ kind: "toggle", user: u })}
                    icon={<Power aria-hidden className="size-4" />}
                    aria-label={`${u.aktif ? "Nyahaktif" : "Aktifkan"} ${u.nama}`}
                    className="px-2"
                  >
                    {u.aktif ? "Nyahaktif" : "Aktifkan"}
                  </ClayButton>
                  <ClayButton
                    variant="danger"
                    disabled={self}
                    onClick={() => askDelete(u)}
                    icon={<Trash2 aria-hidden className="size-4" />}
                    aria-label={`Padam ${u.nama}`}
                  >
                    Padam
                  </ClayButton>
                </div>
              </ClayCard>
            </li>
          );
        })}
      </ul>

      {editing && data && (
        <UserFormModal
          key={editing === "new" ? "new" : editing.user_id}
          open
          user={editing === "new" ? undefined : editing}
          users={data.users}
          assignments={data.assignments}
          units={data.units}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {pending && (
        <ConfirmDialog
          open
          danger={pending.kind === "delete"}
          busy={busy}
          title={
            pending.kind === "toggle"
              ? pending.user.aktif ? "Nyahaktif pengguna?" : "Aktifkan pengguna?"
              : pending.linked ? "Tidak boleh dipadam" : "Padam pengguna?"
          }
          confirmLabel={
            pending.kind === "toggle"
              ? pending.user.aktif ? "Nyahaktif" : "Aktifkan"
              : !pending.linked ? "Padam kekal"
              : pending.user.aktif ? "Nyahaktif sahaja"
              : "Tutup"
          }
          onCancel={() => setPending(null)}
          onConfirm={() => {
            if (pending.kind === "delete" && pending.linked) {
              // Linked records: offer deactivation instead (or just close if already inactive).
              setPending(pending.user.aktif ? { kind: "toggle", user: pending.user } : null);
            } else void confirmPending();
          }}
        >
          {pending.kind === "toggle" &&
            (pending.user.aktif
              ? `${pending.user.nama} tidak akan dapat log masuk sehingga diaktifkan semula.`
              : `${pending.user.nama} akan dapat log masuk semula.`)}
          {pending.kind === "delete" &&
            (pending.linked
              ? `${pending.user.nama} mempunyai ${pending.linked} rekod berkaitan (laporan, ahli, notifikasi atau pemakluman). Untuk menjaga rekod, pengguna ini hanya boleh dinyahaktifkan${pending.user.aktif ? "." : ", dan ia sudah tidak aktif."}`
              : `${pending.user.nama} dan semua peranannya akan dipadam secara kekal. Tindakan ini tidak boleh dibatalkan.`)}
        </ConfirmDialog>
      )}
    </AdminFrame>
  );
}
