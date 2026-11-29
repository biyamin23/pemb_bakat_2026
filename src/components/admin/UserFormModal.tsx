"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCheckbox } from "@/components/ui/ClayCheckbox";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { writeAudit } from "@/lib/audit";
import { isPenasihat, ROLE_LABELS, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { ROLES, type Role, type UnitKoku, type User, type UserRole } from "@/lib/types";
import { normalizeNoGaji } from "@/lib/utils/normalize";

interface RoleRow {
  key: number;
  role: Role | "";
  unit_id: string;
}

export interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Editing this user; omit to add a new one. */
  user?: User;
  assignments: UserRole[];
  users: User[];
  units: UnitKoku[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assignmentKey(role: Role, unitId: string | null): string {
  return `${role}|${unitId ?? ""}`;
}

/** Add or edit a user and their roles (User_Roles). Every save is written to Audit_Logs. */
export function UserFormModal({ open, onClose, onSaved, user, assignments, users, units }: UserFormModalProps) {
  const { user: actor } = useAuth();
  const own = user ? assignments.filter((a) => a.user_id === user.user_id) : [];

  const [nama, setNama] = useState(user?.nama ?? "");
  const [noGaji, setNoGaji] = useState(user?.no_gaji ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [jawatan, setJawatan] = useState(user?.jawatan ?? "");
  const [aktif, setAktif] = useState(user?.aktif ?? true);
  const [rows, setRows] = useState<RoleRow[]>(() =>
    own.length > 0
      ? own.map((a, i) => ({ key: i, role: a.role, unit_id: a.unit_id ?? "" }))
      : [{ key: 0, role: "", unit_id: "" }],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function updateRow(key: number, patch: Partial<RoleRow>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!nama.trim()) e.nama = "Nama wajib diisi.";
    const ng = normalizeNoGaji(noGaji);
    if (!ng) e.no_gaji = "No Gaji wajib diisi.";
    else if (users.some((u) => u.user_id !== user?.user_id && normalizeNoGaji(u.no_gaji) === ng)) {
      e.no_gaji = "No Gaji ini sudah digunakan oleh pengguna lain.";
    }
    if (email.trim() && !EMAIL.test(email.trim())) e.email = "Format emel tidak sah.";

    const seen = new Set<string>();
    rows.forEach((r) => {
      if (!r.role) e[`role-${r.key}`] = "Pilih peranan.";
      else if (isPenasihat(r.role) && !r.unit_id) e[`unit-${r.key}`] = "Pilih unit untuk Penasihat.";
      else {
        const k = assignmentKey(r.role, isPenasihat(r.role) ? r.unit_id : null);
        if (seen.has(k)) e[`role-${r.key}`] = "Peranan ini berulang.";
        seen.add(k);
      }
    });
    if (rows.length === 0) e.roles = "Sekurang-kurangnya satu peranan diperlukan.";
    return e;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0 || !actor) return;
    setSaving(true);
    try {

      const fields = {
        nama: nama.trim(),
        no_gaji: normalizeNoGaji(noGaji),
        email: email.trim(),
        jawatan: jawatan.trim(),
        aktif,
      };
      const saved = user ? await repository.update("Users", user.user_id, fields) : await repository.create("Users", fields);

      // Sync roles: remove dropped assignments, add new ones, keep the rest untouched.
      const desired = new Map(
        rows.map((r) => {
          const role = r.role as Role;
          const unitId = isPenasihat(role) ? r.unit_id : null;
          return [assignmentKey(role, unitId), { role, unitId }];
        }),
      );
      const current = new Map(own.map((a) => [assignmentKey(a.role, a.unit_id), a]));
      for (const [key, a] of current) if (!desired.has(key)) await repository.remove("User_Roles", a.assignment_id);
      for (const [key, d] of desired) {
        if (current.has(key)) continue;
        await repository.create("User_Roles", {
          user_id: saved.user_id,
          role: d.role,
          kategori_koku: roleKategori(d.role),
          unit_id: d.unitId,
        });
      }

      const roleText = [...desired.values()]
        .map((d) => ROLE_LABELS[d.role] + (d.unitId ? ` (${units.find((u) => u.unit_id === d.unitId)?.nama_unit})` : ""))
        .join(", ");
      await writeAudit(
        actor,
        user ? "KEMASKINI_PENGGUNA" : "TAMBAH_PENGGUNA",
        "PENGGUNA",
        `${saved.nama} (${saved.no_gaji}) — peranan: ${roleText}`,
      );
    } catch (e) {
      showError(e);
      setSaving(false);
      return;
    }
    setSaving(false);
    onSaved();
  }

  return (
    <ClayModal
      open={open}
      onClose={onClose}
      title={user ? "Kemas Kini Pengguna" : "Tambah Pengguna"}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="user-form" loading={saving}>
            Simpan
          </ClayButton>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClayInput label="Nama" value={nama} onChange={(e) => setNama(e.target.value)} error={errors.nama} />
        <ClayInput
          label="No Gaji"
          value={noGaji}
          onChange={(e) => setNoGaji(e.target.value)}
          autoCapitalize="characters"
          spellCheck={false}
          error={errors.no_gaji}
        />
        <ClayInput label="Emel" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <ClayInput label="Jawatan" value={jawatan} onChange={(e) => setJawatan(e.target.value)} />
        <ClayCheckbox label="Akaun aktif" description="Pengguna tidak aktif tidak boleh log masuk." checked={aktif} onChange={(e) => setAktif(e.target.checked)} />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold">Peranan</legend>
          {rows.map((row, index) => {
            const kategori = row.role ? roleKategori(row.role) : null;
            const needsUnit = row.role !== "" && isPenasihat(row.role);
            return (
              <div key={row.key} className="flex flex-col gap-3 rounded-2xl bg-input/60 p-3">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <ClaySelect
                      label={`Peranan ${index + 1}`}
                      value={row.role}
                      placeholder="Pilih peranan"
                      options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
                      onChange={(e) => updateRow(row.key, { role: e.target.value as Role, unit_id: "" })}
                      error={errors[`role-${row.key}`]}
                    />
                  </div>
                  <ClayButton
                    variant="ghost"
                    aria-label={`Buang peranan ${index + 1}`}
                    disabled={rows.length === 1}
                    onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                    className="mb-0.5 px-0"
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </ClayButton>
                </div>
                {needsUnit && (
                  <ClaySelect
                    label="Unit"
                    value={row.unit_id}
                    placeholder="Pilih unit"
                    options={units
                      .filter((u) => u.kategori === kategori)
                      .map((u) => ({ value: u.unit_id, label: u.nama_unit + (u.status === "AKTIF" ? "" : " (tidak aktif)") }))}
                    onChange={(e) => updateRow(row.key, { unit_id: e.target.value })}
                    error={errors[`unit-${row.key}`]}
                  />
                )}
              </div>
            );
          })}
          {errors.roles && <p role="alert" className="text-sm font-medium text-danger">{errors.roles}</p>}
          <ClayButton
            variant="secondary"
            icon={<Plus aria-hidden className="size-5" />}
            onClick={() => setRows((prev) => [...prev, { key: Math.max(-1, ...prev.map((r) => r.key)) + 1, role: "", unit_id: "" }])}
          >
            Tambah peranan
          </ClayButton>
        </fieldset>
      </form>
    </ClayModal>
  );
}
