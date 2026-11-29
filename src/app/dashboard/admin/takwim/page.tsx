"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { ADMIN_SECTIONS, AdminFrame } from "@/components/admin/AdminFrame";
import { RowActions } from "@/components/admin/RowActions";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { writeAudit } from "@/lib/audit";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { KATEGORI_KOKU, type TakwimKoku } from "@/lib/types";
import { formatTarikh } from "@/lib/utils/format";

type Kategori = TakwimKoku["kategori"];
const KATEGORI_OPTIONS = [
  { value: "UMUM", label: "Umum" },
  ...KATEGORI_KOKU.map((k) => ({ value: k, label: KATEGORI_LABELS[k] })),
];
const label = (k: Kategori) => (k === "UMUM" ? "Umum" : KATEGORI_LABELS[k]);

function TakwimForm({ item, onClose, onSaved }: { item?: TakwimKoku; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [tarikh, setTarikh] = useState(item?.tarikh ?? "");
  const [perkara, setPerkara] = useState(item?.perkara ?? "");
  const [kategori, setKategori] = useState<Kategori>(item?.kategori ?? "UMUM");
  const [catatan, setCatatan] = useState(item?.catatan ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!tarikh) e.tarikh = "Tarikh wajib diisi.";
    if (!perkara.trim()) e.perkara = "Perkara wajib diisi.";
    setErrors(e);
    if (Object.keys(e).length > 0 || !user) return;
    setSaving(true);
    try {
      const fields = { tarikh, perkara: perkara.trim(), kategori, catatan: catatan.trim() };
      if (item) await repository.update("Takwim_Koku", item.id, fields);
      else await repository.create("Takwim_Koku", fields);
      await writeAudit(user, item ? "KEMASKINI_TAKWIM" : "TAMBAH_TAKWIM", "TAKWIM", `${fields.tarikh} — ${fields.perkara}`);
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
      title={item ? "Kemas Kini Takwim" : "Tambah Takwim"}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="takwim-form" loading={saving}>
            Simpan
          </ClayButton>
        </>
      }
    >
      <form id="takwim-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClayInput label="Tarikh" type="date" value={tarikh} onChange={(e) => setTarikh(e.target.value)} error={errors.tarikh} />
        <ClayInput label="Perkara" value={perkara} onChange={(e) => setPerkara(e.target.value)} error={errors.perkara} />
        <ClaySelect label="Kategori" value={kategori} options={KATEGORI_OPTIONS} onChange={(e) => setKategori(e.target.value as Kategori)} />
        <ClayInput label="Catatan (opsyenal)" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
      </form>
    </ClayModal>
  );
}

/** Admin · Takwim Koku: add, edit or delete calendar entries. */
export default function UrusTakwimPage() {
  const { user } = useAuth();
  const { data, reload } = useAsyncData(
    async () => (await repository.list("Takwim_Koku")).sort((a, b) => a.tarikh.localeCompare(b.tarikh)),
    [],
  );
  const [editing, setEditing] = useState<TakwimKoku | "new" | null>(null);
  const [deleting, setDeleting] = useState<TakwimKoku | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting || !user) return;
    setBusy(true);
    try {
      await repository.remove("Takwim_Koku", deleting.id);
      await writeAudit(user, "PADAM_TAKWIM", "TAKWIM", `${deleting.tarikh} — ${deleting.perkara}`);
    } catch (e) {
      showError(e);
      setBusy(false);
      return;
    }
    setBusy(false);
    setDeleting(null);
    reload();
  }

  return (
    <AdminFrame permission="maklumat:manage" sections={ADMIN_SECTIONS}>
      <ClayButton icon={<Plus aria-hidden className="size-5" />} onClick={() => setEditing("new")} className="self-start">
        Tambah Takwim
      </ClayButton>
      {data && data.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Takwim kosong" />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {data?.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.perkara}</p>
                  <p className="text-sm text-muted">
                    {formatTarikh(t.tarikh)}
                    {t.catatan && ` · ${t.catatan}`}
                  </p>
                </div>
                <ClayBadge tone="blue" className="hidden sm:inline-flex">
                  {label(t.kategori)}
                </ClayBadge>
                <RowActions name={t.perkara} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} />
              </li>
            ))}
          </ul>
        </ClayCard>
      )}

      {editing && (
        <TakwimForm
          key={editing === "new" ? "new" : editing.id}
          item={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog open danger busy={busy} title="Padam takwim?" confirmLabel="Padam" onCancel={() => setDeleting(null)} onConfirm={confirmDelete}>
          &ldquo;{deleting.perkara}&rdquo; ({formatTarikh(deleting.tarikh)}) akan dipadam secara kekal.
        </ConfirmDialog>
      )}
    </AdminFrame>
  );
}
