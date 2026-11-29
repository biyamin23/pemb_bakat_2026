"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Save, Send } from "lucide-react";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayTextarea } from "@/components/ui/ClayTextarea";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { LaporanPertemuan, UnitKoku } from "@/lib/types";
import { todayIso } from "@/lib/utils/format";
import { saveLaporan } from "@/lib/actions";
import { canEditLaporan, findRancangan, nextBilPertemuan, validateLaporan, type Actor, type LaporanInput } from "@/lib/workflow";
import { AttendanceChecklist } from "./AttendanceChecklist";
import { PhotoUploader } from "./PhotoUploader";

interface Loaded {
  unit: UnitKoku;
  members: { no_maktab: string; nama: string }[];
  existing: LaporanPertemuan | null;
  initial: LaporanInput;
}

async function load(actor: Actor, laporanId?: string): Promise<Loaded | { error: string }> {
  const existing = laporanId ? await repository.get("Laporan_Pertemuan", laporanId) : null;
  if (laporanId && !existing) return { error: "Laporan tidak dijumpai." };
  if (existing && !canEditLaporan(actor, existing)) return { error: "Laporan ini tidak boleh diubah (sudah dihantar atau bukan unit anda)." };
  const unitId = existing?.unit_id ?? actor.unitId;
  const unit = unitId ? await repository.get("Unit_Koku", unitId) : null;
  if (!unit) return { error: "Anda belum ditetapkan kepada unit." };

  const [ahli, pelajar, kehadiran, bil] = await Promise.all([
    repository.list("Ahli_Unit", (a) => a.unit_id === unit.unit_id),
    repository.list("Pelajar"),
    existing ? repository.list("Kehadiran", (k) => k.laporan_id === existing.laporan_id) : Promise.resolve([]),
    existing ? Promise.resolve(existing.bil_pertemuan) : nextBilPertemuan(unit.unit_id),
  ]);
  const names = new Map(pelajar.map((p) => [p.no_maktab, p.nama]));
  return {
    unit,
    existing,
    members: ahli
      .map((a) => ({ no_maktab: a.no_maktab, nama: names.get(a.no_maktab) ?? a.no_maktab }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "ms")),
    initial: {
      tarikh: existing?.tarikh ?? todayIso(),
      bil_pertemuan: bil,
      masa_mula: existing?.masa_mula ?? "",
      masa_tamat: existing?.masa_tamat ?? "",
      objektif: existing?.objektif ?? "",
      aktiviti: existing?.aktiviti ?? "",
      gambar_urls: existing?.gambar_urls ?? [],
      tidakHadir: kehadiran[0]?.senarai_tidak_hadir_no_maktab ?? [],
    },
  };
}

/** Wrapper: loads the unit, members and (when editing) the report, then shows the form. */
export function LaporanForm({ actor, laporanId }: { actor: Actor; laporanId?: string }) {
  const { data } = useAsyncData(() => load(actor, laporanId), [actor.unitId, laporanId]);
  if (!data) return null;
  if ("error" in data) {
    return (
      <ClayCard className="text-sm">
        {data.error}{" "}
        <Link href="/dashboard/laporan" className="font-semibold text-blue-700 underline">
          Kembali ke senarai laporan
        </Link>
      </ClayCard>
    );
  }
  return <Form actor={actor} loaded={data} />;
}

function Form({ actor, loaded }: { actor: Actor; loaded: Loaded }) {
  const router = useRouter();
  const { unit, members, existing } = loaded;
  const [input, setInput] = useState<LaporanInput>(loaded.initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState<"draf" | "hantar" | null>(null);

  // Gate: the Rancangan Tahunan for the report's year must be approved before submitting.
  const tahun = Number(input.tarikh.slice(0, 4)) || new Date().getFullYear();
  // Wrapped in an object so "still loading" (null) differs from "no plan yet" ({ rt: null }).
  const { data: gate } = useAsyncData(async () => ({ rt: await findRancangan(unit.unit_id, tahun) }), [unit.unit_id, tahun]);
  const rt = gate?.rt ?? null;
  const gateOpen = rt?.status === "DISAHKAN";

  const set = <K extends keyof LaporanInput>(key: K, value: LaporanInput[K]) => setInput((prev) => ({ ...prev, [key]: value }));

  async function save(submit: boolean) {
    const e = validateLaporan(input, submit);
    setErrors(e);
    setError(undefined);
    if (Object.keys(e).length > 0) {
      setError("Sila betulkan medan yang ditanda.");
      return;
    }
    setSaving(submit ? "hantar" : "draf");
    try {
      const saved = await saveLaporan(actor, unit, existing, input, submit);
      router.push(`/dashboard/laporan/${saved.laporan_id}`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void save(true);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {gate && !gateOpen && (
        <div role="alert" className="flex items-start gap-3 rounded-3xl bg-amber-100 p-4 text-amber-900">
          <Lock aria-hidden className="mt-0.5 size-5 shrink-0" />
          <div className="text-sm">
            <p className="font-bold">Laporan dikunci</p>
            <p>
              Rancangan Tahunan {tahun} bagi {unit.nama_unit} {rt ? "belum disahkan" : "belum diisi"}. Anda boleh simpan draf, tetapi
              laporan hanya boleh dihantar selepas Rancangan Tahunan disahkan.
            </p>
            <Link href="/dashboard/rancangan-tahunan" className="mt-2 inline-flex min-h-11 items-center font-semibold underline">
              Buka Rancangan Tahunan
            </Link>
          </div>
        </div>
      )}

      {existing?.status === "PERLU_PEMBETULAN" && existing.ulasan && (
        <div role="note" className="rounded-3xl bg-red-100 p-4 text-sm text-red-800">
          <p className="font-bold">Ulasan penyemak</p>
          <p>{existing.ulasan}</p>
        </div>
      )}

      <ClayCard as="section" aria-labelledby="maklumat" className="flex flex-col gap-4">
        <h2 id="maklumat" className="font-bold">
          Maklumat pertemuan
        </h2>
        <dl className="grid grid-cols-1 gap-3 rounded-2xl bg-input/60 p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Jenis laporan</dt>
            <dd className="font-semibold">
              <ClayBadge tone="blue">{unit.kategori}</ClayBadge> {KATEGORI_LABELS[unit.kategori]}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Disediakan oleh</dt>
            <dd className="font-semibold">
              {actor.user.nama} · Guru Penasihat {unit.nama_unit}
            </dd>
          </div>
        </dl>
        <div className="grid grid-cols-2 gap-3">
          <ClayInput label="Tarikh" type="date" value={input.tarikh} onChange={(e) => set("tarikh", e.target.value)} error={errors.tarikh} />
          <ClayInput
            label="Bil. pertemuan"
            type="number"
            inputMode="numeric"
            min={1}
            value={Number.isNaN(input.bil_pertemuan) ? "" : input.bil_pertemuan}
            onChange={(e) => set("bil_pertemuan", e.target.valueAsNumber)}
            error={errors.bil_pertemuan}
          />
          <ClayInput label="Masa mula" type="time" value={input.masa_mula} onChange={(e) => set("masa_mula", e.target.value)} error={errors.masa_mula} />
          <ClayInput label="Masa tamat" type="time" value={input.masa_tamat} onChange={(e) => set("masa_tamat", e.target.value)} error={errors.masa_tamat} />
        </div>
        <ClayTextarea label="Objektif" rows={3} value={input.objektif} onChange={(e) => set("objektif", e.target.value)} error={errors.objektif} />
        <ClayTextarea label="Aktiviti" rows={5} value={input.aktiviti} onChange={(e) => set("aktiviti", e.target.value)} error={errors.aktiviti} />
      </ClayCard>

      <ClayCard as="section" aria-label="Kehadiran">
        <AttendanceChecklist members={members} absent={new Set(input.tidakHadir)} onChange={(absent) => set("tidakHadir", [...absent])} />
      </ClayCard>

      <ClayCard as="section" aria-label="Gambar">
        <PhotoUploader photos={input.gambar_urls} onChange={(photos) => set("gambar_urls", photos)} error={errors.gambar} />
      </ClayCard>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-100 px-4 py-3 text-sm font-medium text-red-800">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ClayButton variant="secondary" onClick={() => save(false)} loading={saving === "draf"} disabled={saving !== null} icon={<Save aria-hidden className="size-5" />}>
          Simpan Draf
        </ClayButton>
        <ClayButton
          type="submit"
          loading={saving === "hantar"}
          disabled={saving !== null || !gateOpen}
          icon={gateOpen ? <Send aria-hidden className="size-5" /> : <Lock aria-hidden className="size-5" />}
        >
          {gateOpen ? "Hantar Laporan" : "Hantar dikunci"}
        </ClayButton>
      </div>
    </form>
  );
}
