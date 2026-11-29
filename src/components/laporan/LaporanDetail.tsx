"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, ClipboardCheck, FileSearch, Pencil, Printer, RotateCcw } from "lucide-react";
import { useActor } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClayTextarea } from "@/components/ui/ClayTextarea";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { formatMasa, formatTarikh } from "@/lib/utils/format";
import { reviewLaporan } from "@/lib/actions";
import { canEditLaporan, canViewLaporan, reviewActions } from "@/lib/workflow";

type Action = "DISEMAK" | "DISAHKAN" | "PERLU_PEMBETULAN";
const ACTION_LABEL: Record<Action, string> = {
  DISEMAK: "Selesai Semak",
  DISAHKAN: "Sahkan Laporan",
  PERLU_PEMBETULAN: "Pulangkan untuk Pembetulan",
};

async function load(id: string) {
  const laporan = await repository.get("Laporan_Pertemuan", id);
  if (!laporan) return { missing: true as const };
  const [unit, kehadiran, users, pelajar] = await Promise.all([
    repository.get("Unit_Koku", laporan.unit_id),
    repository.list("Kehadiran", (k) => k.laporan_id === id),
    repository.list("Users"),
    repository.list("Pelajar"),
  ]);
  const name = (uid: string | null) => (uid ? (users.find((u) => u.user_id === uid)?.nama ?? uid) : null);
  const pelajarNames = new Map(pelajar.map((p) => [p.no_maktab, p.nama]));
  const k = kehadiran[0] ?? null;
  return {
    laporan,
    unitName: unit?.nama_unit ?? laporan.unit_id,
    kehadiran: k,
    tidakHadir: (k?.senarai_tidak_hadir_no_maktab ?? []).map((no) => ({ no, nama: pelajarNames.get(no) ?? no })),
    penyedia: name(laporan.disediakan_oleh),
    penyemak: name(laporan.disemak_oleh),
    pengesah: name(laporan.disahkan_oleh),
  };
}

/** Full report with attendance, photos and status trail; shows edit or review actions for the active role. */
export function LaporanDetail() {
  const { id } = useParams<{ id: string }>();
  const actor = useActor();
  const { data, reload } = useAsyncData(() => load(id), [id]);
  const [action, setAction] = useState<Action | null>(null);
  const [ulasan, setUlasan] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();

  if (!actor || !data) return null; // still loading
  if ("missing" in data || !canViewLaporan(actor, data.laporan)) {
    return <EmptyState icon={FileSearch} title="Laporan tidak dijumpai" description="Laporan ini tiada atau di luar bidang kuasa peranan aktif anda." />;
  }

  const { laporan, kehadiran } = data;
  const actions = reviewActions(actor, laporan);
  const editable = canEditLaporan(actor, laporan);

  async function confirm() {
    if (!action || !actor || !data || "missing" in data) return;
    setBusy(true);
    setError(undefined);
    try {
      await reviewLaporan(actor, data.laporan, data.unitName, action, ulasan);
      setDone(action === "PERLU_PEMBETULAN" ? "Laporan dipulangkan kepada Penasihat." : action === "DISEMAK" ? "Laporan ditanda selesai semak." : "Laporan disahkan.");
      setAction(null);
      setUlasan("");
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-5">
      <ClayCard as="section" aria-labelledby="lp-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="lp-title" className="text-lg font-bold">
              Bil. {laporan.bil_pertemuan} · {data.unitName}
            </h2>
            <p className="text-sm text-muted">
              {KATEGORI_LABELS[laporan.kategori]} · {formatTarikh(laporan.tarikh)}
              {laporan.masa_mula && ` · ${laporan.masa_mula}–${laporan.masa_tamat}`}
            </p>
          </div>
          <ClayBadge status={laporan.status} />
        </div>
        {done && <p role="status" className="rounded-2xl bg-emerald-100 px-4 py-3 text-sm font-medium text-emerald-800">{done}</p>}
        {laporan.ulasan && (laporan.status === "PERLU_PEMBETULAN" || laporan.status === "DIHANTAR") && (
          <div role="note" className="rounded-2xl bg-red-100 px-4 py-3 text-sm text-red-800">
            <p className="font-semibold">{laporan.status === "DIHANTAR" ? "Ulasan terdahulu" : "Ulasan penyemak"}</p>
            <p>{laporan.ulasan}</p>
          </div>
        )}
        <dl className="grid grid-cols-1 gap-3 text-sm">
          <div>
            <dt className="font-semibold">Objektif</dt>
            <dd className="whitespace-pre-line">{laporan.objektif || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold">Aktiviti</dt>
            <dd className="whitespace-pre-line">{laporan.aktiviti || "—"}</dd>
          </div>
        </dl>
      </ClayCard>

      <ClayCard as="section" aria-labelledby="kh-title" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 id="kh-title" className="font-bold">
            Kehadiran
          </h2>
          {kehadiran && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800 tabular-nums">
              {kehadiran.jumlah_hadir} / {kehadiran.jumlah_ahli} Hadir
            </span>
          )}
        </div>
        {!kehadiran && <p className="text-sm text-muted">Tiada rekod kehadiran.</p>}
        {data.tidakHadir.length > 0 && (
          <div className="text-sm">
            <p className="font-semibold">Tidak hadir:</p>
            <ul className="list-inside list-disc text-muted">
              {data.tidakHadir.map((p) => (
                <li key={p.no}>
                  {p.nama} <span className="font-mono">({p.no})</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </ClayCard>

      {laporan.gambar_urls.length > 0 && (
        <ClayCard as="section" aria-labelledby="gb-title" className="flex flex-col gap-3">
          <h2 id="gb-title" className="font-bold">
            Gambar aktiviti
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {laporan.gambar_urls.map((src, i) => (
              <li key={i} className="aspect-square overflow-hidden rounded-2xl bg-input">
                {/* eslint-disable-next-line @next/next/no-img-element -- stored data URL / Drive link */}
                <img src={src} alt={`Gambar aktiviti ${i + 1}`} className="size-full object-cover" />
              </li>
            ))}
          </ul>
        </ClayCard>
      )}

      <ClayCard as="section" aria-labelledby="jejak-title" className="flex flex-col gap-2 text-sm">
        <h2 id="jejak-title" className="font-bold">
          Jejak status
        </h2>
        <p>
          <span className="text-muted">Disediakan oleh:</span> {data.penyedia} · {laporan.jawatan_penyedia}{" "}
          <span className="text-muted">({formatMasa(laporan.tarikh_cipta)})</span>
        </p>
        <p>
          <span className="text-muted">Disemak oleh:</span> {data.penyemak ?? "—"}
          {laporan.tarikh_semak && <span className="text-muted"> ({formatMasa(laporan.tarikh_semak)})</span>}
        </p>
        <p>
          <span className="text-muted">Disahkan oleh:</span> {data.pengesah ? `${data.pengesah} · ${laporan.jawatan_pengesah}` : "—"}
          {laporan.tarikh_sah && <span className="text-muted"> ({formatMasa(laporan.tarikh_sah)})</span>}
        </p>
      </ClayCard>

      {laporan.status === "DISAHKAN" && (
        <Link href={`/cetak/laporan/${laporan.laporan_id}`} className="clay-btn clay-btn-primary">
          <Printer aria-hidden className="size-5" />
          Muat Turun / Cetak PDF
        </Link>
      )}

      {(editable || actions.length > 0) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {editable && (
            <Link href={`/dashboard/laporan/${laporan.laporan_id}/edit`} className="clay-btn clay-btn-primary">
              <Pencil aria-hidden className="size-5" />
              {laporan.status === "DRAF" ? "Sambung Isi / Hantar" : "Betulkan & Hantar Semula"}
            </Link>
          )}
          {actions.includes("PERLU_PEMBETULAN") && (
            <ClayButton variant="secondary" icon={<RotateCcw aria-hidden className="size-5" />} onClick={() => setAction("PERLU_PEMBETULAN")}>
              {ACTION_LABEL.PERLU_PEMBETULAN}
            </ClayButton>
          )}
          {actions.includes("DISEMAK") && (
            <ClayButton icon={<ClipboardCheck aria-hidden className="size-5" />} onClick={() => setAction("DISEMAK")}>
              {ACTION_LABEL.DISEMAK}
            </ClayButton>
          )}
          {actions.includes("DISAHKAN") && (
            <ClayButton icon={<Check aria-hidden className="size-5" />} onClick={() => setAction("DISAHKAN")}>
              {ACTION_LABEL.DISAHKAN}
            </ClayButton>
          )}
        </div>
      )}

      {action && (
        <ClayModal
          open
          onClose={() => setAction(null)}
          title={ACTION_LABEL[action]}
          footer={
            <>
              <ClayButton variant="secondary" onClick={() => setAction(null)} disabled={busy}>
                Batal
              </ClayButton>
              <ClayButton onClick={confirm} loading={busy}>
                {action === "PERLU_PEMBETULAN" ? "Pulangkan" : "Sahkan tindakan"}
              </ClayButton>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              {action === "DISEMAK" && "Laporan akan dihantar kepada Ketua Penyelaras dan TPPB untuk pengesahan."}
              {action === "DISAHKAN" && "Nama dan jawatan anda akan direkodkan sebagai pengesah laporan ini."}
              {action === "PERLU_PEMBETULAN" && "Penasihat akan dimaklumkan dan boleh membetulkan serta menghantar semula."}
            </p>
            {action === "PERLU_PEMBETULAN" && <ClayTextarea label="Ulasan (wajib)" rows={3} value={ulasan} onChange={(e) => setUlasan(e.target.value)} />}
            {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          </div>
        </ClayModal>
      )}
    </div>
  );
}
