"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import { ADMIN_SECTIONS, AdminFrame } from "@/components/admin/AdminFrame";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { writeAudit } from "@/lib/audit";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { KATEGORI_KOKU, type KategoriKoku, type UnitKoku, type UnitStatus } from "@/lib/types";

function UnitForm({ unit, units, onClose, onSaved }: { unit?: UnitKoku; units: UnitKoku[]; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [nama, setNama] = useState(unit?.nama_unit ?? "");
  const [kategori, setKategori] = useState<KategoriKoku | "">(unit?.kategori ?? "");
  const [status, setStatus] = useState<UnitStatus>(unit?.status ?? "AKTIF");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!nama.trim()) e.nama = "Nama unit wajib diisi.";
    if (!kategori) e.kategori = "Pilih kategori.";
    else if (
      units.some(
        (u) => u.unit_id !== unit?.unit_id && u.kategori === kategori && u.nama_unit.toLowerCase() === nama.trim().toLowerCase(),
      )
    ) {
      e.nama = "Unit dengan nama ini sudah wujud dalam kategori yang sama.";
    }
    setErrors(e);
    if (Object.keys(e).length > 0 || !user || !kategori) return;

    setSaving(true);
    try {
      const fields = { nama_unit: nama.trim(), kategori, status };
      const saved = unit ? await repository.update("Unit_Koku", unit.unit_id, fields) : await repository.create("Unit_Koku", fields);
      await writeAudit(user, unit ? "KEMASKINI_UNIT" : "TAMBAH_UNIT", "UNIT_KOKU", `${saved.nama_unit} (${saved.kategori}, ${saved.status})`);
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
      title={unit ? "Kemas Kini Unit" : "Daftar Unit Koku"}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="unit-form" loading={saving}>
            Simpan
          </ClayButton>
        </>
      }
    >
      <form id="unit-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClayInput label="Nama unit" value={nama} onChange={(e) => setNama(e.target.value)} error={errors.nama} />
        <ClaySelect
          label="Kategori"
          value={kategori}
          placeholder="Pilih kategori"
          options={KATEGORI_KOKU.map((k) => ({ value: k, label: `${KATEGORI_LABELS[k]} (${k})` }))}
          onChange={(e) => setKategori(e.target.value as KategoriKoku)}
          error={errors.kategori}
        />
        <ClaySelect
          label="Status"
          value={status}
          options={[
            { value: "AKTIF", label: "Aktif" },
            { value: "TIDAK_AKTIF", label: "Tidak aktif" },
          ]}
          onChange={(e) => setStatus(e.target.value as UnitStatus)}
        />
      </form>
    </ClayModal>
  );
}

/** Admin · Unit Koku: register and edit units for BB, KP, SP and SKP. */
export default function UnitPage() {
  const { data, reload } = useAsyncData(
    async () => (await repository.list("Unit_Koku")).sort((a, b) => a.nama_unit.localeCompare(b.nama_unit, "ms")),
    [],
  );
  const [editing, setEditing] = useState<UnitKoku | "new" | null>(null);

  return (
    <AdminFrame permission="unit:manage" sections={ADMIN_SECTIONS}>
      <ClayButton icon={<Plus aria-hidden className="size-5" />} onClick={() => setEditing("new")} className="self-start">
        Daftar Unit
      </ClayButton>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {KATEGORI_KOKU.map((k) => {
          const units = data?.filter((u) => u.kategori === k) ?? [];
          return (
            <ClayCard as="section" key={k} aria-labelledby={`kat-${k}`} className="flex flex-col gap-3">
              <h2 id={`kat-${k}`} className="font-bold">
                {KATEGORI_LABELS[k]} <span className="text-muted">({units.length})</span>
              </h2>
              {data && units.length === 0 && <p className="text-sm text-muted">Belum ada unit.</p>}
              <ul className="flex flex-col gap-1">
                {units.map((u) => (
                  <li key={u.unit_id} className="flex min-h-12 items-center gap-3 rounded-2xl px-2">
                    <span className="min-w-0 flex-1 font-semibold">{u.nama_unit}</span>
                    {u.status === "AKTIF" ? <ClayBadge tone="emerald">Aktif</ClayBadge> : <ClayBadge tone="gray">Tidak aktif</ClayBadge>}
                    <ClayButton variant="ghost" aria-label={`Edit ${u.nama_unit}`} onClick={() => setEditing(u)} className="px-0">
                      <Pencil aria-hidden className="size-5" />
                    </ClayButton>
                  </li>
                ))}
              </ul>
            </ClayCard>
          );
        })}
      </div>

      {editing && data && (
        <UnitForm
          key={editing === "new" ? "new" : editing.unit_id}
          unit={editing === "new" ? undefined : editing}
          units={data}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </AdminFrame>
  );
}
