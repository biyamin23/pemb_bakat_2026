"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FileUp, Pencil, Search, UserPlus } from "lucide-react";
import { ADMIN_SECTIONS, AdminFrame } from "@/components/admin/AdminFrame";
import { ImportPelajarModal } from "@/components/admin/ImportPelajarModal";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayCheckbox } from "@/components/ui/ClayCheckbox";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { EmptyState } from "@/components/ui/EmptyState";
import { writeAudit } from "@/lib/audit";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import type { Pelajar } from "@/lib/types";
import { normalizeNoMaktab } from "@/lib/utils/csvParser";

function PelajarForm({
  pelajar,
  all,
  onClose,
  onSaved,
}: {
  pelajar?: Pelajar;
  all: Pelajar[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const [noMaktab, setNoMaktab] = useState(pelajar?.no_maktab ?? "");
  const [nama, setNama] = useState(pelajar?.nama ?? "");
  const [rumah, setRumah] = useState(pelajar?.rumah_sukan ?? "");
  const [tingkatan, setTingkatan] = useState(pelajar?.tingkatan ? String(pelajar.tingkatan) : "");
  const [kelas, setKelas] = useState(pelajar?.kelas ?? "");
  const [aktif, setAktif] = useState(pelajar?.aktif ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const houses = [...new Set(all.map((p) => p.rumah_sukan).filter(Boolean))].sort();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const id = normalizeNoMaktab(noMaktab);
    const e: Record<string, string> = {};
    if (!id) e.no_maktab = "No Maktab wajib diisi.";
    else if (!pelajar && all.some((p) => p.no_maktab === id)) e.no_maktab = "No Maktab ini sudah didaftarkan.";
    if (!nama.trim()) e.nama = "Nama wajib diisi.";
    setErrors(e);
    if (Object.keys(e).length > 0 || !user) return;

    setSaving(true);
    try {
      const fields: Pelajar = {
        no_maktab: pelajar?.no_maktab ?? id,
        nama: nama.trim(),
        rumah_sukan: rumah.trim(),
        ...(tingkatan ? { tingkatan: Number(tingkatan) } : {}),
        ...(kelas.trim() ? { kelas: kelas.trim() } : {}),
        aktif,
      };
      if (pelajar) {
        // Clear optional fields that were emptied.
        await repository.update("Pelajar", pelajar.no_maktab, { ...fields, tingkatan: fields.tingkatan, kelas: fields.kelas });
      } else {
        await repository.create("Pelajar", fields);
      }
      await writeAudit(user, pelajar ? "KEMASKINI_PELAJAR" : "TAMBAH_PELAJAR", "PELAJAR", `${fields.nama} (${fields.no_maktab})`);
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
      title={pelajar ? "Kemas Kini Pelajar" : "Daftar Pelajar"}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="pelajar-form" loading={saving}>
            Simpan
          </ClayButton>
        </>
      }
    >
      <form id="pelajar-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClayInput
          label="No Maktab"
          value={noMaktab}
          onChange={(e) => setNoMaktab(e.target.value)}
          disabled={Boolean(pelajar)}
          hint={pelajar ? "No Maktab tidak boleh diubah." : undefined}
          autoCapitalize="characters"
          spellCheck={false}
          error={errors.no_maktab}
        />
        <ClayInput label="Nama" value={nama} onChange={(e) => setNama(e.target.value)} error={errors.nama} />
        <ClayInput label="Rumah sukan" value={rumah} onChange={(e) => setRumah(e.target.value)} list="senarai-rumah" />
        <datalist id="senarai-rumah">
          {houses.map((h) => (
            <option key={h} value={h} />
          ))}
        </datalist>
        <div className="grid grid-cols-2 gap-3">
          <ClaySelect
            label="Tingkatan"
            value={tingkatan}
            placeholder="—"
            options={[1, 2, 3, 4, 5].map((t) => ({ value: String(t), label: String(t) }))}
            onChange={(e) => setTingkatan(e.target.value)}
          />
          <ClayInput label="Kelas" value={kelas} onChange={(e) => setKelas(e.target.value)} />
        </div>
        {pelajar && <ClayCheckbox label="Pelajar aktif" checked={aktif} onChange={(e) => setAktif(e.target.checked)} />}
      </form>
    </ClayModal>
  );
}

/** Admin · Pelajar: register, edit and bulk-import students. */
export default function PelajarPage() {
  const { data, reload } = useAsyncData(
    async () => (await repository.list("Pelajar")).sort((a, b) => a.nama.localeCompare(b.nama, "ms")),
    [],
  );
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Pelajar | "new" | null>(null);
  const [importing, setImporting] = useState(false);

  // "#import" (the Admin dashboard shortcut) opens the import modal. Checked after a tick:
  // on client navigation the URL hash is applied after this page first renders.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (window.location.hash === "#import") setImporting(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const q = query.trim().toLowerCase();
  const results = (data ?? []).filter((p) => !q || p.nama.toLowerCase().includes(q) || p.no_maktab.toLowerCase().includes(q));

  return (
    <AdminFrame permission="pelajar:manage" sections={ADMIN_SECTIONS}>
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <ClayButton icon={<UserPlus aria-hidden className="size-5" />} onClick={() => setEditing("new")}>
          Daftar
        </ClayButton>
        <ClayButton
          variant="secondary"
          icon={<FileUp aria-hidden className="size-5" />}
          onClick={() => setImporting(true)}
          aria-label="Import pukal CSV/Excel"
        >
          Import
        </ClayButton>
      </div>
      <ClayInput label="Cari pelajar" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nama atau No Maktab" />
      <p role="status" className="text-sm text-muted">
        {data ? `${results.length} pelajar (${data.filter((p) => p.aktif).length} aktif)` : "Memuatkan…"}
      </p>

      {data && results.length === 0 ? (
        <EmptyState icon={Search} title="Tiada padanan" />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {results.map((p) => (
              <li key={p.no_maktab} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.nama}</p>
                  <p className="text-sm text-muted">
                    <span className="font-mono">{p.no_maktab}</span>
                    {p.rumah_sukan && ` · ${p.rumah_sukan}`}
                    {p.kelas && ` · ${p.kelas}`}
                  </p>
                </div>
                {!p.aktif && <ClayBadge tone="gray">Tidak aktif</ClayBadge>}
                <ClayButton variant="ghost" aria-label={`Edit ${p.nama}`} onClick={() => setEditing(p)} className="px-0">
                  <Pencil aria-hidden className="size-5" />
                </ClayButton>
              </li>
            ))}
          </ul>
        </ClayCard>
      )}

      {editing && data && (
        <PelajarForm
          key={editing === "new" ? "new" : editing.no_maktab}
          pelajar={editing === "new" ? undefined : editing}
          all={data}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {importing && data && (
        <ImportPelajarModal
          existingNoMaktab={new Set(data.map((p) => p.no_maktab))}
          onClose={() => {
            setImporting(false);
            if (window.location.hash) history.replaceState(null, "", window.location.pathname);
          }}
          onImported={reload}
        />
      )}
    </AdminFrame>
  );
}
