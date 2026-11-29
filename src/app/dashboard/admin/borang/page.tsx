"use client";

import { useState, type FormEvent } from "react";
import { FileText, Plus } from "lucide-react";
import { ADMIN_SECTIONS, AdminFrame } from "@/components/admin/AdminFrame";
import { RowActions } from "@/components/admin/RowActions";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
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
import { KATEGORI_KOKU, type MuatTurun } from "@/lib/types";
import { formatTarikh, todayIso } from "@/lib/utils/format";

type Kategori = MuatTurun["kategori"];
const KATEGORI_OPTIONS = [
  { value: "UMUM", label: "Umum" },
  ...KATEGORI_KOKU.map((k) => ({ value: k, label: KATEGORI_LABELS[k] })),
];

/** Only https links are accepted, so a link can never run script. */
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function BorangForm({ item, onClose, onSaved }: { item?: MuatTurun; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [nama, setNama] = useState(item?.nama_borang ?? "");
  const [kategori, setKategori] = useState<Kategori>(item?.kategori ?? "UMUM");
  const [url, setUrl] = useState(item && item.drive_url !== "#" ? item.drive_url : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!nama.trim()) e.nama = "Nama borang wajib diisi.";
    if (url.trim() && !isHttpsUrl(url.trim())) e.url = "Pautan mesti bermula dengan https://";
    setErrors(e);
    if (Object.keys(e).length > 0 || !user) return;
    setSaving(true);
    const fields = { nama_borang: nama.trim(), kategori, drive_url: url.trim() || "#" };
    if (item) await repository.update("Muat_Turun", item.id, fields);
    else await repository.create("Muat_Turun", { ...fields, drive_file_id: "", tarikh_muat_naik: todayIso() });
    await writeAudit(user, item ? "KEMASKINI_BORANG" : "TAMBAH_BORANG", "MUAT_TURUN", fields.nama_borang);
    onSaved();
  }

  return (
    <ClayModal
      open
      onClose={onClose}
      title={item ? "Kemas Kini Borang" : "Tambah Borang"}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="borang-form" loading={saving}>
            Simpan
          </ClayButton>
        </>
      }
    >
      <form id="borang-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClayInput label="Nama borang" value={nama} onChange={(e) => setNama(e.target.value)} error={errors.nama} />
        <ClaySelect label="Kategori" value={kategori} options={KATEGORI_OPTIONS} onChange={(e) => setKategori(e.target.value as Kategori)} />
        <ClayInput
          label="Pautan Google Drive (opsyenal)"
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://drive.google.com/…"
          hint="Muat naik fail terus ke Drive akan ditambah dalam Fasa 6."
          error={errors.url}
        />
      </form>
    </ClayModal>
  );
}

/** Admin · Borang: list of downloadable PDF forms. */
export default function UrusBorangPage() {
  const { user } = useAuth();
  const { data, reload } = useAsyncData(
    async () => (await repository.list("Muat_Turun")).sort((a, b) => b.tarikh_muat_naik.localeCompare(a.tarikh_muat_naik)),
    [],
  );
  const [editing, setEditing] = useState<MuatTurun | "new" | null>(null);
  const [deleting, setDeleting] = useState<MuatTurun | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting || !user) return;
    setBusy(true);
    await repository.remove("Muat_Turun", deleting.id);
    await writeAudit(user, "PADAM_BORANG", "MUAT_TURUN", deleting.nama_borang);
    setBusy(false);
    setDeleting(null);
    reload();
  }

  return (
    <AdminFrame permission="muat_turun:manage" sections={ADMIN_SECTIONS}>
      <ClayButton icon={<Plus aria-hidden className="size-5" />} onClick={() => setEditing("new")} className="self-start">
        Tambah Borang
      </ClayButton>
      {data && data.length === 0 ? (
        <EmptyState icon={FileText} title="Tiada borang" />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {data?.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{b.nama_borang}</p>
                  <p className="text-sm text-muted">
                    {b.kategori === "UMUM" ? "Umum" : b.kategori} · {formatTarikh(b.tarikh_muat_naik)}
                  </p>
                </div>
                {b.drive_url === "#" ? <ClayBadge tone="amber">Tiada fail</ClayBadge> : <ClayBadge tone="emerald">Ada pautan</ClayBadge>}
                <RowActions name={b.nama_borang} onEdit={() => setEditing(b)} onDelete={() => setDeleting(b)} />
              </li>
            ))}
          </ul>
        </ClayCard>
      )}

      {editing && (
        <BorangForm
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
        <ConfirmDialog open danger busy={busy} title="Padam borang?" confirmLabel="Padam" onCancel={() => setDeleting(null)} onConfirm={confirmDelete}>
          &ldquo;{deleting.nama_borang}&rdquo; akan dibuang daripada Pusat Muat Turun.
        </ConfirmDialog>
      )}
    </AdminFrame>
  );
}
