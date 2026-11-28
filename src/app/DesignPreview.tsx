"use client";

import { useEffect, useState } from "react";
import { FileText, RotateCcw, Search } from "lucide-react";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { EmptyState } from "@/components/ui/EmptyState";
import { KATEGORI_LABELS, ROLE_LABELS } from "@/lib/permissions";
import { repository, resetMockData } from "@/lib/repositories";
import { KATEGORI_KOKU, REPORT_STATUSES, TABLE_NAMES, type TableName } from "@/lib/types";

async function loadCounts(): Promise<Partial<Record<TableName, number>>> {
  const entries = await Promise.all(
    TABLE_NAMES.map(async (table) => [table, (await repository.list(table)).length] as const),
  );
  return Object.fromEntries(entries);
}

/** Temporary Phase 0 page to check the clay components and mock repository at mobile width. */
export function DesignPreview() {
  const [modalOpen, setModalOpen] = useState(false);
  const [counts, setCounts] = useState<Partial<Record<TableName, number>>>({});

  async function refreshCounts() {
    setCounts(await loadCounts());
  }

  useEffect(() => {
    let active = true;
    loadCounts().then((result) => {
      if (active) setCounts(result);
    });
    return () => {
      active = false;
    };
  }, []);

  async function addSampleAnnouncement() {
    await repository.create("Pengumuman", {
      tajuk: "Pengumuman ujian",
      kandungan: "Dicipta dari halaman pratonton Fasa 0.",
      tarikh: new Date().toISOString().slice(0, 10),
      dibuat_oleh: "u-02",
      aktif: true,
    });
    await refreshCounts();
  }

  async function reset() {
    resetMockData();
    await refreshCounts();
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 pb-24 pt-6 md:max-w-3xl md:px-8 md:pt-10 lg:max-w-6xl">
      <header className="mb-5 flex flex-col gap-1 md:mb-6">
        <p className="text-sm font-semibold text-muted">Fasa 0 · Pratonton reka bentuk</p>
        <h1 className="text-2xl font-bold md:text-3xl">Pembangunan Bakat MRSM</h1>
      </header>

      {/* Single column on mobile; packed columns (masonry-style) on tablet and desktop. */}
      <div className="columns-1 gap-6 md:columns-2 lg:columns-3 [&>section]:mb-5 [&>section]:break-inside-avoid md:[&>section]:mb-6">
        <ClayCard as="section" className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Butang</h2>
          <ClayButton fullWidth icon={<FileText aria-hidden className="size-5" />}>
            Hantar Laporan
          </ClayButton>
          <div className="grid grid-cols-2 gap-3">
            <ClayButton variant="secondary">Simpan Draf</ClayButton>
            <ClayButton variant="danger">Pulangkan</ClayButton>
            <ClayButton variant="ghost">Batal</ClayButton>
            <ClayButton loading>Memuat</ClayButton>
          </div>
          <ClayButton variant="secondary" onClick={() => setModalOpen(true)}>
            Buka Modal
          </ClayButton>
        </ClayCard>

        <ClayCard as="section" className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Medan Borang</h2>
          <ClayInput label="No Gaji" placeholder="Contoh: 100101" inputMode="numeric" hint="Masukkan No Gaji anda." />
          <ClayInput label="Objektif" defaultValue="" error="Objektif wajib diisi." />
          <ClaySelect
            label="Kategori Koku"
            placeholder="Pilih kategori"
            options={KATEGORI_KOKU.map((k) => ({ value: k, label: KATEGORI_LABELS[k] }))}
          />
        </ClayCard>

        <ClayCard as="section" className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Status Laporan</h2>
          <div className="flex flex-wrap gap-2">
            {REPORT_STATUSES.map((s) => (
              <ClayBadge key={s} status={s} />
            ))}
          </div>
        </ClayCard>

        <ClayCard as="section" padded={false}>
          <EmptyState
            icon={Search}
            title="Tiada laporan"
            description="Laporan pertemuan yang anda isi akan dipaparkan di sini."
            action={<ClayButton variant="secondary">Isi Laporan Baharu</ClayButton>}
          />
        </ClayCard>

        <ClayCard as="section" className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Data Olokan (13 tab)</h2>
          <dl className="grid grid-cols-1 gap-y-1 text-sm">
            {TABLE_NAMES.map((table) => (
              <div key={table} className="flex justify-between gap-2">
                <dt className="text-muted">{table}</dt>
                <dd className="font-semibold" data-testid={`count-${table}`}>
                  {counts[table] ?? "…"}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-3">
            <ClayButton variant="secondary" onClick={addSampleAnnouncement}>
              + Pengumuman
            </ClayButton>
            <ClayButton variant="ghost" icon={<RotateCcw aria-hidden className="size-4" />} onClick={reset}>
              Set Semula
            </ClayButton>
          </div>
          <p className="text-sm text-muted">{Object.keys(ROLE_LABELS).length} role ditakrifkan.</p>
        </ClayCard>
      </div>

      <ClayModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Pulangkan Laporan"
        footer={
          <>
            <ClayButton variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </ClayButton>
            <ClayButton onClick={() => setModalOpen(false)}>Hantar Ulasan</ClayButton>
          </>
        }
      >
        <ClayInput label="Ulasan" placeholder="Nyatakan pembetulan yang diperlukan" />
      </ClayModal>
    </main>
  );
}
