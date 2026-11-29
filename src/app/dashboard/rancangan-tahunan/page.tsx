"use client";

import { useState } from "react";
import { CalendarRange, Check, Lock, RotateCcw, Send } from "lucide-react";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { useActor } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClayTextarea } from "@/components/ui/ClayTextarea";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPenasihat, isPengesah, KATEGORI_LABELS, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { RancanganTahunan, UnitKoku } from "@/lib/types";
import { formatTarikh } from "@/lib/utils/format";
import { decideRancangan, saveRancangan } from "@/lib/actions";
import { canDecideRancangan, findRancangan, type Actor } from "@/lib/workflow";

const TAHUN = new Date().getFullYear();

function Ulasan({ text }: { text: string }) {
  return (
    <div role="note" className="rounded-2xl bg-red-100 px-4 py-3 text-sm text-red-800">
      <p className="font-semibold">Ulasan penyemak</p>
      <p>{text}</p>
    </div>
  );
}

/** Penasihat: fill, save and submit the unit's plan. Locked once submitted. */
function PenasihatView({ actor }: { actor: Actor }) {
  const { data, reload } = useAsyncData(async () => {
    if (!actor.unitId) return null;
    const [unit, rt] = await Promise.all([repository.get("Unit_Koku", actor.unitId), findRancangan(actor.unitId, TAHUN)]);
    return unit ? { unit, rt } : null;
  }, [actor.unitId]);
  const [isi, setIsi] = useState<string | null>(null);
  const [saving, setSaving] = useState<"draf" | "hantar" | null>(null);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();

  if (!actor.unitId) return <EmptyState icon={CalendarRange} title="Tiada unit" description="Anda belum ditetapkan kepada unit." />;
  if (!data) return null;

  const { unit, rt } = data;
  const editable = !rt || rt.status === "DRAF" || rt.status === "PERLU_PEMBETULAN";
  const text = isi ?? rt?.isi_rancangan ?? "";

  async function save(submit: boolean) {
    setSaving(submit ? "hantar" : "draf");
    setError(undefined);
    setMessage(undefined);
    try {
      await saveRancangan(actor, unit, TAHUN, text, submit);
      setMessage(submit ? "Rancangan Tahunan dihantar untuk pengesahan." : "Draf disimpan.");
      setIsi(null);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
    setSaving(null);
  }

  return (
    <ClayCard as="section" aria-labelledby="rt-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="rt-title" className="text-lg font-bold">
          {unit.nama_unit} · {TAHUN}
        </h2>
        {rt ? <ClayBadge status={rt.status} /> : <ClayBadge tone="gray">Belum diisi</ClayBadge>}
      </div>
      {rt?.status === "PERLU_PEMBETULAN" && rt.ulasan && <Ulasan text={rt.ulasan} />}
      {rt?.status === "DISAHKAN" && (
        <p className="text-sm text-emerald-800">Disahkan pada {rt.tarikh_sah && formatTarikh(rt.tarikh_sah)}. Laporan Pertemuan dibuka untuk unit ini.</p>
      )}
      {rt?.status === "DIHANTAR" && <p className="text-sm text-muted">Menunggu pengesahan Penyelaras, Ketua Penyelaras atau TPPB.</p>}

      {editable ? (
        <>
          <ClayTextarea
            label="Isi Rancangan Tahunan"
            rows={8}
            value={text}
            onChange={(e) => setIsi(e.target.value)}
            placeholder="Senaraikan program, sasaran dan tarikh bagi setiap bulan."
          />
          {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          {message && <p role="status" className="text-sm font-medium text-emerald-800">{message}</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ClayButton variant="secondary" onClick={() => save(false)} loading={saving === "draf"} disabled={saving !== null}>
              Simpan Draf
            </ClayButton>
            <ClayButton onClick={() => save(true)} loading={saving === "hantar"} disabled={saving !== null} icon={<Send aria-hidden className="size-5" />}>
              Hantar untuk Pengesahan
            </ClayButton>
          </div>
        </>
      ) : (
        <>
          {message && <p role="status" className="text-sm font-medium text-emerald-800">{message}</p>}
          <div className="rounded-2xl bg-input px-4 py-3">
            <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-muted">
              <Lock aria-hidden className="size-4" /> Dikunci selepas dihantar
            </p>
            <p className="whitespace-pre-line text-sm leading-relaxed">{rt?.isi_rancangan}</p>
          </div>
        </>
      )}
    </ClayCard>
  );
}

/** Penyelaras (own category), Ketua Penyelaras and TPPB: approve or return submitted plans. */
function ReviewerView({ actor }: { actor: Actor }) {
  const kategori = roleKategori(actor.role);
  const [filter, setFilter] = useState("MENUNGGU");
  const [deciding, setDeciding] = useState<{ rt: RancanganTahunan; unit: UnitKoku; approve: boolean } | null>(null);
  const [ulasan, setUlasan] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const { data, reload } = useAsyncData(async () => {
    const [units, rts] = await Promise.all([
      repository.list("Unit_Koku", (u) => u.status === "AKTIF" && (isPengesah(actor.role) || u.kategori === kategori)),
      repository.list("Rancangan_Tahunan", (r) => r.tahun === TAHUN),
    ]);
    return units
      .map((unit) => ({ unit, rt: rts.find((r) => r.unit_id === unit.unit_id) ?? null }))
      .sort((a, b) => a.unit.kategori.localeCompare(b.unit.kategori) || a.unit.nama_unit.localeCompare(b.unit.nama_unit, "ms"));
  }, [actor.role]);

  const rows = (data ?? []).filter((r) => filter === "SEMUA" || r.rt?.status === "DIHANTAR");
  const waiting = (data ?? []).filter((r) => r.rt?.status === "DIHANTAR").length;

  async function decide() {
    if (!deciding) return;
    setBusy(true);
    setError(undefined);
    try {
      await decideRancangan(actor, deciding.rt, deciding.unit, deciding.approve, ulasan);
      setDeciding(null);
      setUlasan("");
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <FilterChips
        label="Penapis Rancangan Tahunan"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "MENUNGGU", label: `Menunggu (${waiting})` },
          { value: "SEMUA", label: `Semua unit (${data?.length ?? 0})` },
        ]}
      />
      {data && rows.length === 0 ? (
        <EmptyState icon={CalendarRange} title="Tiada Rancangan Tahunan menunggu" description={`Tahun ${TAHUN}.`} />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {rows.map(({ unit, rt }) => (
            <li key={unit.unit_id}>
              <ClayCard className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{unit.nama_unit}</p>
                    <p className="text-sm text-muted">{KATEGORI_LABELS[unit.kategori]} · {TAHUN}</p>
                  </div>
                  {rt ? <ClayBadge status={rt.status} /> : <ClayBadge tone="gray">Belum diisi</ClayBadge>}
                </div>
                {rt?.isi_rancangan && <p className="line-clamp-4 whitespace-pre-line text-sm">{rt.isi_rancangan}</p>}
                {rt?.status === "PERLU_PEMBETULAN" && rt.ulasan && <Ulasan text={rt.ulasan} />}
                {rt?.status === "DIHANTAR" && canDecideRancangan(actor.role, unit.kategori) && (
                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <ClayButton variant="secondary" icon={<RotateCcw aria-hidden className="size-4" />} onClick={() => setDeciding({ rt, unit, approve: false })}>
                      Pulangkan
                    </ClayButton>
                    <ClayButton icon={<Check aria-hidden className="size-4" />} onClick={() => setDeciding({ rt, unit, approve: true })}>
                      Sahkan
                    </ClayButton>
                  </div>
                )}
              </ClayCard>
            </li>
          ))}
        </ul>
      )}

      {deciding && (
        <ClayModal
          open
          onClose={() => setDeciding(null)}
          title={deciding.approve ? "Sahkan Rancangan Tahunan?" : "Pulangkan untuk Pembetulan"}
          footer={
            <>
              <ClayButton variant="secondary" onClick={() => setDeciding(null)} disabled={busy}>
                Batal
              </ClayButton>
              <ClayButton onClick={decide} loading={busy}>
                {deciding.approve ? "Sahkan" : "Pulangkan"}
              </ClayButton>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              {deciding.unit.nama_unit} · {TAHUN}.{" "}
              {deciding.approve ? "Selepas disahkan, Penasihat boleh menghantar Laporan Pertemuan." : "Penasihat akan dimaklumkan dengan ulasan anda."}
            </p>
            {!deciding.approve && <ClayTextarea label="Ulasan (wajib)" rows={3} value={ulasan} onChange={(e) => setUlasan(e.target.value)} />}
            {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          </div>
        </ClayModal>
      )}
    </>
  );
}

/** Rancangan Tahunan Koku: Penasihat fill it; Penyelaras, Ketua Penyelaras or TPPB approve it in one step. */
export default function RancanganTahunanPage() {
  const actor = useActor();
  if (!actor) return null;
  const canFill = isPenasihat(actor.role);
  return (
    <AdminFrame permission={canFill ? "rancangan:fill" : isPengesah(actor.role) ? "laporan:confirm" : "laporan:review"}>
      {canFill ? <PenasihatView key={actor.unitId} actor={actor} /> : <ReviewerView key={actor.role} actor={actor} />}
    </AdminFrame>
  );
}
