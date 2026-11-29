"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, GraduationCap, Loader2, Printer } from "lucide-react";
import { useActor, useAuth } from "@/components/auth/AuthContext";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { formatMasa, formatTarikh } from "@/lib/utils/format";
import { canViewLaporan } from "@/lib/workflow";

async function load(id: string) {
  const laporan = await repository.get("Laporan_Pertemuan", id);
  if (!laporan) return { missing: true as const };
  const [unit, kehadiran, ahli, pelajar, users] = await Promise.all([
    repository.get("Unit_Koku", laporan.unit_id),
    repository.list("Kehadiran", (k) => k.laporan_id === id),
    repository.list("Ahli_Unit", (a) => a.unit_id === laporan.unit_id),
    repository.list("Pelajar"),
    repository.list("Users"),
  ]);
  const nama = (no: string) => pelajar.find((p) => p.no_maktab === no)?.nama ?? no;
  const user = (uid: string | null) => (uid ? users.find((u) => u.user_id === uid) : undefined);
  const k = kehadiran[0] ?? null;
  const absent = new Set(k?.senarai_tidak_hadir_no_maktab ?? []);
  const byName = (a: { nama: string }, b: { nama: string }) => a.nama.localeCompare(b.nama, "ms");
  return {
    laporan,
    unitName: unit?.nama_unit ?? laporan.unit_id,
    kehadiran: k,
    // Present = current members not marked absent (the sheet stores only the absent list).
    hadir: ahli.filter((a) => !absent.has(a.no_maktab)).map((a) => ({ no: a.no_maktab, nama: nama(a.no_maktab) })).sort(byName),
    tidakHadir: [...absent].map((no) => ({ no, nama: nama(no) })).sort(byName),
    penyedia: user(laporan.disediakan_oleh),
    penyemak: user(laporan.disemak_oleh),
    pengesah: user(laporan.disahkan_oleh),
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex border-b border-slate-300 last:border-b-0">
      <dt className="w-36 shrink-0 bg-slate-100 px-3 py-1.5 font-semibold">{label}</dt>
      <dd className="flex-1 px-3 py-1.5">{children}</dd>
    </div>
  );
}

function SignBox({ title, nama, jawatan, tarikh }: { title: string; nama?: string; jawatan?: string | null; tarikh?: string | null }) {
  return (
    <div className="flex flex-col border border-slate-400 break-inside-avoid">
      <p className="border-b border-slate-400 bg-slate-100 px-3 py-1.5 text-center font-bold">{title}</p>
      <div className="flex min-h-28 flex-1 flex-col justify-end gap-0.5 px-3 py-2">
        <p className="mb-auto text-center text-[10px] italic text-slate-600">{nama ? "Disahkan secara digital melalui sistem" : ""}</p>
        <p className="font-bold">{nama ?? "—"}</p>
        <p>{jawatan ?? "—"}</p>
        <p className="text-slate-700">Tarikh: {tarikh ? formatTarikh(tarikh) : "—"}</p>
      </div>
    </div>
  );
}

/**
 * Official A4 report for a DISAHKAN Laporan Pertemuan. "Cetak / Simpan PDF" opens the
 * browser print dialog; @page in globals.css sets A4 with 14 mm margins.
 */
export function LaporanCetak() {
  const { id } = useParams<{ id: string }>();
  const { status } = useAuth();
  const actor = useActor();
  const { data } = useAsyncData(() => load(id), [id]);

  if (status === "loading" || (actor && !data)) {
    return (
      <div role="status" className="flex flex-1 items-center justify-center gap-3 p-10 text-muted">
        <Loader2 aria-hidden className="size-6 animate-spin" /> Memuatkan…
      </div>
    );
  }
  const blocked =
    !actor ? "Sila log masuk untuk melihat laporan ini."
    : !data || "missing" in data ? "Laporan tidak dijumpai."
    : !canViewLaporan(actor, data.laporan) ? "Laporan ini di luar bidang kuasa peranan aktif anda."
    : data.laporan.status !== "DISAHKAN" ? "PDF rasmi hanya tersedia selepas laporan disahkan."
    : null;
  if (blocked || !data || "missing" in data) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 p-6 text-center">
        <p role="alert">{blocked}</p>
        <Link href={actor ? "/dashboard" : "/"} className="clay-btn clay-btn-secondary">
          Kembali
        </Link>
      </div>
    );
  }

  const { laporan, kehadiran } = data;
  const jumlah = kehadiran?.jumlah_ahli ?? 0;
  const hadirCount = kehadiran?.jumlah_hadir ?? 0;

  return (
    <div className="flex flex-col items-center gap-4 px-2 py-4 print:block print:p-0">
      <div className="sticky top-2 z-10 flex w-full max-w-[210mm] items-center justify-between gap-2 rounded-3xl bg-surface/95 p-2 shadow-[var(--shadow-clay-sm)] print:hidden">
        <Link href={`/dashboard/laporan/${laporan.laporan_id}`} className="clay-btn clay-btn-secondary">
          <ArrowLeft aria-hidden className="size-5" />
          Kembali
        </Link>
        <button type="button" onClick={() => window.print()} className="clay-btn clay-btn-primary">
          <Printer aria-hidden className="size-5" />
          Cetak / Simpan PDF
        </button>
      </div>

      <article
        aria-label="Laporan rasmi"
        className="laporan-a4 w-full max-w-[210mm] bg-white p-5 text-[12px] leading-snug text-black shadow-[var(--shadow-clay)] sm:p-[14mm] print:max-w-none print:p-0 print:shadow-none"
      >
        <header className="flex items-center gap-3 border-b-2 border-black pb-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-[#2a55d8] text-[#2a55d8]">
            <GraduationCap aria-hidden className="size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold tracking-wide">PEMBANGUNAN BAKAT MRSM</p>
            <p className="font-semibold">LAPORAN PERTEMUAN KOKURIKULUM</p>
          </div>
          <span className="shrink-0 rounded border border-emerald-700 px-2 py-1 text-[11px] font-bold text-emerald-800">DISAHKAN</span>
        </header>

        <section aria-label="Maklumat pertemuan" className="mt-4">
          <dl className="border border-slate-400">
            <Field label="Kategori">
              {KATEGORI_LABELS[laporan.kategori]} ({laporan.kategori})
            </Field>
            <Field label="Unit">{data.unitName}</Field>
            <Field label="Tarikh">{formatTarikh(laporan.tarikh)}</Field>
            <Field label="Bil. pertemuan">{laporan.bil_pertemuan}</Field>
            <Field label="Masa">
              {laporan.masa_mula} – {laporan.masa_tamat}
            </Field>
          </dl>
        </section>

        <section aria-labelledby="c-kehadiran" className="mt-4 break-inside-avoid">
          <h2 id="c-kehadiran" className="mb-1.5 text-[13px] font-bold uppercase">
            Kehadiran
          </h2>
          <p className="mb-2">
            Jumlah ahli: <b>{jumlah}</b> · Hadir: <b>{hadirCount}</b> · Tidak hadir: <b>{jumlah - hadirCount}</b>
            {jumlah > 0 && <> · Peratus kehadiran: <b>{Math.round((hadirCount / jumlah) * 100)}%</b></>}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
            {[
              { title: "Hadir", rows: data.hadir },
              { title: "Tidak hadir", rows: data.tidakHadir },
            ].map((col) => (
              <div key={col.title} className="border border-slate-400">
                <p className="border-b border-slate-400 bg-slate-100 px-2 py-1 font-semibold">
                  {col.title} ({col.rows.length})
                </p>
                {col.rows.length === 0 ? (
                  <p className="px-2 py-1 text-slate-600">—</p>
                ) : (
                  <ol className="list-inside list-decimal px-2 py-1 text-[11px]">
                    {col.rows.map((p) => (
                      <li key={p.no}>
                        {p.nama} <span className="text-slate-600">({p.no})</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="c-objektif" className="mt-4 break-inside-avoid">
          <h2 id="c-objektif" className="mb-1 text-[13px] font-bold uppercase">
            Objektif
          </h2>
          <p className="whitespace-pre-line">{laporan.objektif}</p>
        </section>

        <section aria-labelledby="c-aktiviti" className="mt-4">
          <h2 id="c-aktiviti" className="mb-1 text-[13px] font-bold uppercase">
            Aktiviti
          </h2>
          <p className="whitespace-pre-line">{laporan.aktiviti}</p>
        </section>

        {laporan.gambar_urls.length > 0 && (
          <section aria-labelledby="c-gambar" className="mt-4">
            <h2 id="c-gambar" className="mb-1.5 text-[13px] font-bold uppercase">
              Gambar aktiviti
            </h2>
            <ul className="grid grid-cols-2 gap-3">
              {laporan.gambar_urls.map((src, i) => (
                <li key={i} className="break-inside-avoid border border-slate-300 bg-slate-50 p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- stored data URL / Drive link */}
                  <img src={src} alt={`Gambar aktiviti ${i + 1}`} className="h-[55mm] w-full object-contain" />
                  <p className="pt-1 text-center text-[10px] text-slate-600">Gambar {i + 1}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="c-sah" className="mt-5 break-inside-avoid">
          <h2 id="c-sah" className="mb-1.5 text-[13px] font-bold uppercase">
            Pengesahan
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3">
            <SignBox title="Disediakan oleh" nama={data.penyedia?.nama} jawatan={laporan.jawatan_penyedia} tarikh={laporan.tarikh_cipta} />
            <SignBox
              title="Disemak oleh"
              nama={data.penyemak?.nama}
              jawatan={data.penyemak ? `Penyelaras ${KATEGORI_LABELS[laporan.kategori]}` : null}
              tarikh={laporan.tarikh_semak}
            />
            <SignBox title="Disahkan oleh" nama={data.pengesah?.nama} jawatan={laporan.jawatan_pengesah} tarikh={laporan.tarikh_sah} />
          </div>
        </section>

        <footer className="mt-5 border-t border-slate-300 pt-2 text-[10px] text-slate-600">
          Dokumen dijana oleh sistem Pembangunan Bakat MRSM pada {formatMasa(new Date().toISOString())} · ID: {laporan.laporan_id}
        </footer>
      </article>
    </div>
  );
}
