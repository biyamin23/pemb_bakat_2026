"use client";

import { useState, type FormEvent } from "react";
import { UserPlus, X } from "lucide-react";
import { ADMIN_SECTIONS, AdminFrame } from "@/components/admin/AdminFrame";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { writeAudit } from "@/lib/audit";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPenasihat, KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { KATEGORI_KOKU, type Role, type UnitKoku, type User, type UserRole } from "@/lib/types";

async function load() {
  const [units, users, roles] = await Promise.all([
    repository.list("Unit_Koku"),
    repository.list("Users", (u) => u.aktif),
    repository.list("User_Roles", (r) => isPenasihat(r.role)),
  ]);
  return {
    units: units.sort((a, b) => a.nama_unit.localeCompare(b.nama_unit, "ms")),
    users: users.sort((a, b) => a.nama.localeCompare(b.nama, "ms")),
    roles,
  };
}

function AssignForm({
  unit,
  units,
  users,
  roles,
  onClose,
  onSaved,
}: {
  unit?: UnitKoku;
  units: UnitKoku[];
  users: User[];
  roles: UserRole[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user: actor } = useAuth();
  const [unitId, setUnitId] = useState(unit?.unit_id ?? "");
  const [userId, setUserId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!unitId) e.unit = "Pilih unit.";
    if (!userId) e.user = "Pilih guru.";
    else if (roles.some((r) => r.user_id === userId && r.unit_id === unitId)) e.user = "Guru ini sudah menjadi penasihat unit tersebut.";
    setErrors(e);
    const target = units.find((u) => u.unit_id === unitId);
    const guru = users.find((u) => u.user_id === userId);
    if (Object.keys(e).length > 0 || !actor || !target || !guru) return;

    setSaving(true);
    try {
      await repository.create("User_Roles", {
        user_id: guru.user_id,
        role: `PENASIHAT_${target.kategori}` as Role,
        kategori_koku: target.kategori,
        unit_id: target.unit_id,
      });
      await writeAudit(actor, "TETAP_PENASIHAT", "PENASIHAT", `${guru.nama} → ${target.nama_unit} (${target.kategori})`);
    } catch (e) {
      showError(e);
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <ClayModal
      open
      onClose={onClose}
      title="Tetapkan Guru Penasihat"
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="assign-form" loading={saving}>
            Tetapkan
          </ClayButton>
        </>
      }
    >
      <form id="assign-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClaySelect
          label="Unit"
          value={unitId}
          placeholder="Pilih unit"
          options={units.map((u) => ({ value: u.unit_id, label: `${u.nama_unit} (${u.kategori})${u.status === "AKTIF" ? "" : " — tidak aktif"}` }))}
          onChange={(e) => setUnitId(e.target.value)}
          error={errors.unit}
        />
        <ClaySelect
          label="Guru"
          value={userId}
          placeholder="Pilih guru"
          options={users.map((u) => ({ value: u.user_id, label: `${u.nama} (${u.no_gaji})` }))}
          onChange={(e) => setUserId(e.target.value)}
          error={errors.user}
        />
        <p className="text-sm text-muted">Seorang guru boleh menjadi penasihat lebih daripada satu unit.</p>
      </form>
    </ClayModal>
  );
}

/** Admin · Guru Penasihat: assign teachers to units (multi-unit supported). */
export default function PenasihatPage() {
  const { user: actor } = useAuth();
  const { data, reload } = useAsyncData(load, []);
  const [assignTo, setAssignTo] = useState<UnitKoku | "any" | null>(null);
  const [removing, setRemoving] = useState<{ role: UserRole; guru: string; unit: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const userNames = new Map((data?.users ?? []).map((u) => [u.user_id, u.nama]));

  async function confirmRemove() {
    if (!removing || !actor) return;
    setBusy(true);
    try {
      await repository.remove("User_Roles", removing.role.assignment_id);
      await writeAudit(actor, "BUANG_PENASIHAT", "PENASIHAT", `${removing.guru} ✕ ${removing.unit}`);
    } catch (e) {
      showError(e);
      setBusy(false);
      return;
    }
    setBusy(false);
    setRemoving(null);
    reload();
  }

  return (
    <AdminFrame permission="penasihat:assign" sections={ADMIN_SECTIONS}>
      <ClayButton icon={<UserPlus aria-hidden className="size-5" />} onClick={() => setAssignTo("any")} className="self-start">
        Tetapkan Guru
      </ClayButton>

      {KATEGORI_KOKU.map((k) => {
        const units = data?.units.filter((u) => u.kategori === k) ?? [];
        if (data && units.length === 0) return null;
        return (
          <section key={k} aria-labelledby={`pk-${k}`} className="flex flex-col gap-3">
            <h2 id={`pk-${k}`} className="font-bold">
              {KATEGORI_LABELS[k]}
            </h2>
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {units.map((unit) => {
                const assigned = data?.roles.filter((r) => r.unit_id === unit.unit_id) ?? [];
                return (
                  <li key={unit.unit_id}>
                    <ClayCard className="flex h-full flex-col gap-3">
                      <p className="font-semibold">
                        {unit.nama_unit}
                        {unit.status !== "AKTIF" && <span className="font-normal text-muted"> · tidak aktif</span>}
                      </p>
                      {assigned.length === 0 ? (
                        <p className="text-sm text-danger">Belum ada guru penasihat.</p>
                      ) : (
                        <ul className="flex flex-wrap gap-2">
                          {assigned.map((r) => {
                            const guru = userNames.get(r.user_id) ?? `${r.user_id} (tidak aktif)`;
                            return (
                              <li key={r.assignment_id} className="flex items-center gap-1 rounded-full bg-blue-100 pl-3 text-sm font-semibold text-blue-800">
                                {guru}
                                <button
                                  type="button"
                                  aria-label={`Buang ${guru} daripada ${unit.nama_unit}`}
                                  onClick={() => setRemoving({ role: r, guru, unit: unit.nama_unit })}
                                  className="flex size-11 items-center justify-center rounded-full hover:bg-blue-200 focus-visible:outline-3 focus-visible:outline-primary"
                                >
                                  <X aria-hidden className="size-4" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <ClayButton variant="secondary" onClick={() => setAssignTo(unit)} icon={<UserPlus aria-hidden className="size-4" />} className="mt-auto">
                        Tambah penasihat
                      </ClayButton>
                    </ClayCard>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {assignTo && data && (
        <AssignForm
          unit={assignTo === "any" ? undefined : assignTo}
          units={data.units}
          users={data.users}
          roles={data.roles}
          onClose={() => setAssignTo(null)}
          onSaved={() => {
            setAssignTo(null);
            reload();
          }}
        />
      )}

      {removing && (
        <ConfirmDialog
          open
          danger
          busy={busy}
          title="Buang guru penasihat?"
          confirmLabel="Buang"
          onCancel={() => setRemoving(null)}
          onConfirm={confirmRemove}
        >
          {removing.guru} tidak lagi menjadi penasihat {removing.unit}. Laporan sedia ada tidak terjejas.
        </ConfirmDialog>
      )}
    </AdminFrame>
  );
}
