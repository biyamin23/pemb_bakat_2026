"use client";

import { useState, type FormEvent } from "react";
import { FileText, Plus, Upload } from "lucide-react";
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
import { uploadBorang } from "@/lib/actions";
import { IS_MOCK_PROVIDER, repository } from "@/lib/repositories";
import { KATEGORI_KOKU, type MuatTurun } from "@/lib/types";
import { formatTarikh, todayIso } from "@/lib/utils/format";

type Kategori = MuatTurun["kategori"];
const KATEGORI_OPTIONS = [
  { value: "UMUM", label: "Umum" },
  ...KATEGORI_KOKU.map((k) => ({ value: k, label: KATEGORI_LABELS[k] })),
];

/** Only https links (or files uploaded through the app) are accepted, so a link can never run script. */
function isAllowedUrl(value: string): boolean {
  if (value.startsWith("/api/fail/")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const PDF_MAX = 4 * 1024 * 1024;

function BorangForm({ item, onClose, onSaved }: { item?: MuatTurun; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [nama, setNama] = useState(item?.nama_borang ?? "");
  const [kategori, setKategori] = useState<Kategori>(item?.kategori ?? "UMUM");
  const [url, setUrl] = useState(item && item.drive_url !== "#" ? item.drive_url : "");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!nama.trim()) e.nama = "Nama borang wajib diisi.";
    if (!file && url.trim() && !isAllowedUrl(url.trim())) e.url = "Pautan mesti bermula dengan https://";
    if (file && (file.type !== "application/pdf" || file.size > PDF_MAX)) e.file = "Pilih fail PDF tidak melebihi 4 MB.";
    setErrors(e);
    if (Object.keys(e).length > 0 || !user) return;
    setSaving(true);
    try {
      // A chosen PDF goes to the Drive forms folder; the app serves it privately via /api/fail.
      const uploaded = file ? await uploadBorang(file) : null;
      const fields = {
        nama_borang: nama.trim(),
        kategori,
        drive_url: uploaded ? `${uploaded.url}?download=1` : url.trim() || "#",
        ...(uploaded ? { drive_file_id: uploaded.id, tarikh_muat_naik: todayIso() } : {}),
      };
      if (item) await repository.update("Muat_Turun", item.id, fields);
      else await repository.create("Muat_Turun", { drive_file_id: "", tarikh_muat_naik: todayIso(), ...fields });
      await writeAudit(user, item ? "KEMASKINI_BORANG" : "TAMBAH_BORANG", "MUAT_TURUN", fields.nama_borang);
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
        {!IS_MOCK_PROVIDER && (
          <div className="flex flex-col gap-1.5">
            <label className="clay-btn clay-btn-secondary cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary">
              <Upload aria-hidden className="size-5" />
              {file ? file.name : item?.drive_file_id ? "Ganti fail PDF" : "Pilih fail PDF (≤ 4 MB)"}
              <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            {errors.file && (
              <p role="alert" className="text-sm font-medium text-danger">
                {errors.file}
              </p>
            )}
          </div>
        )}
        {!file && (
          <ClayInput
            label={IS_MOCK_PROVIDER ? "Pautan Google Drive (opsyenal)" : "Atau pautan https (opsyenal)"}
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://drive.google.com/…"
            hint={IS_MOCK_PROVIDER ? "Muat naik fail PDF tersedia apabila disambung ke Google Sheets." : undefined}
            error={errors.url}
          />
        )}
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
    try {
      await repository.remove("Muat_Turun", deleting.id);
      await writeAudit(user, "PADAM_BORANG", "MUAT_TURUN", deleting.nama_borang);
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
