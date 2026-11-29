"use client";

import { useState, type FormEvent } from "react";
import { Megaphone, Plus } from "lucide-react";
import { ADMIN_SECTIONS, AdminFrame } from "@/components/admin/AdminFrame";
import { RowActions } from "@/components/admin/RowActions";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayCheckbox } from "@/components/ui/ClayCheckbox";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClayTextarea } from "@/components/ui/ClayTextarea";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { writeAudit } from "@/lib/audit";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import type { Pengumuman } from "@/lib/types";
import { formatTarikh, todayIso } from "@/lib/utils/format";

function PengumumanForm({ item, onClose, onSaved }: { item?: Pengumuman; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [tajuk, setTajuk] = useState(item?.tajuk ?? "");
  const [kandungan, setKandungan] = useState(item?.kandungan ?? "");
  const [tarikh, setTarikh] = useState(item?.tarikh ?? todayIso());
  const [aktif, setAktif] = useState(item?.aktif ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!tajuk.trim()) e.tajuk = "Tajuk wajib diisi.";
    if (!kandungan.trim()) e.kandungan = "Kandungan wajib diisi.";
    if (!tarikh) e.tarikh = "Tarikh wajib diisi.";
    setErrors(e);
    if (Object.keys(e).length > 0 || !user) return;
    setSaving(true);
    try {
      const fields = { tajuk: tajuk.trim(), kandungan: kandungan.trim(), tarikh, aktif };
      if (item) await repository.update("Pengumuman", item.id, fields);
      else await repository.create("Pengumuman", { ...fields, dibuat_oleh: user.user_id });
      await writeAudit(user, item ? "KEMASKINI_PENGUMUMAN" : "TAMBAH_PENGUMUMAN", "PENGUMUMAN", fields.tajuk);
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
      title={item ? "Kemas Kini Pemakluman" : "Tambah Pemakluman"}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton type="submit" form="pengumuman-form" loading={saving}>
            Simpan
          </ClayButton>
        </>
      }
    >
      <form id="pengumuman-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ClayInput label="Tajuk" value={tajuk} onChange={(e) => setTajuk(e.target.value)} error={errors.tajuk} />
        <ClayTextarea label="Kandungan" value={kandungan} onChange={(e) => setKandungan(e.target.value)} error={errors.kandungan} />
        <ClayInput label="Tarikh" type="date" value={tarikh} onChange={(e) => setTarikh(e.target.value)} error={errors.tarikh} />
        <ClayCheckbox label="Papar kepada pengguna" description="Pemakluman tidak aktif disembunyikan." checked={aktif} onChange={(e) => setAktif(e.target.checked)} />
      </form>
    </ClayModal>
  );
}

/** Admin · Pemakluman: add, edit, hide or delete announcements. */
export default function UrusPengumumanPage() {
  const { user } = useAuth();
  const { data, reload } = useAsyncData(
    async () => (await repository.list("Pengumuman")).sort((a, b) => b.tarikh.localeCompare(a.tarikh)),
    [],
  );
  const [editing, setEditing] = useState<Pengumuman | "new" | null>(null);
  const [deleting, setDeleting] = useState<Pengumuman | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting || !user) return;
    setBusy(true);
    try {
      await repository.remove("Pengumuman", deleting.id);
      await writeAudit(user, "PADAM_PENGUMUMAN", "PENGUMUMAN", deleting.tajuk);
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
        Tambah Pemakluman
      </ClayButton>
      {data && data.length === 0 ? (
        <EmptyState icon={Megaphone} title="Tiada pemakluman" />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {data?.map((p) => (
            <li key={p.id}>
              <ClayCard className="flex h-full items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted">{formatTarikh(p.tarikh)}</p>
                  <p className="font-bold">{p.tajuk}</p>
                  <p className="line-clamp-2 text-sm">{p.kandungan}</p>
                  {!p.aktif && <ClayBadge tone="gray" className="mt-2">Disembunyikan</ClayBadge>}
                </div>
                <RowActions name={p.tajuk} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />
              </ClayCard>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <PengumumanForm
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
        <ConfirmDialog open danger busy={busy} title="Padam pemakluman?" confirmLabel="Padam" onCancel={() => setDeleting(null)} onConfirm={confirmDelete}>
          &ldquo;{deleting.tajuk}&rdquo; akan dipadam secara kekal. Untuk menyembunyikannya sahaja, edit dan nyahtanda &ldquo;Papar kepada pengguna&rdquo;.
        </ConfirmDialog>
      )}
    </AdminFrame>
  );
}
