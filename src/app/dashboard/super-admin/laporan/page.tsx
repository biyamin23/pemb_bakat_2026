"use client";

import { useState } from "react";
import { FileSearch } from "lucide-react";
import { AdminFrame, SUPER_ADMIN_SECTIONS } from "@/components/admin/AdminFrame";
import { LaporanRow } from "@/components/dashboard/parts";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { STATUS_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { KATEGORI_KOKU, REPORT_STATUSES } from "@/lib/types";

async function load() {
  const [laporan, units, users] = await Promise.all([
    repository.list("Laporan_Pertemuan"),
    repository.list("Unit_Koku"),
    repository.list("Users"),
  ]);
  return {
    laporan: laporan.sort((a, b) => b.tarikh.localeCompare(a.tarikh)),
    unitNames: new Map(units.map((u) => [u.unit_id, u.nama_unit])),
    userNames: new Map(users.map((u) => [u.user_id, u.nama])),
  };
}

/** Super Admin · Laporan: every meeting report across categories and statuses. */
export default function SemuaLaporanPage() {
  const { data } = useAsyncData(load, []);
  const [kategori, setKategori] = useState("SEMUA");
  const [status, setStatus] = useState("SEMUA");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const results = (data?.laporan ?? []).filter((l) => {
    const unit = data?.unitNames.get(l.unit_id) ?? "";
    const penyedia = data?.userNames.get(l.disediakan_oleh) ?? "";
    return (
      (kategori === "SEMUA" || l.kategori === kategori) &&
      (status === "SEMUA" || l.status === status) &&
      (!q || unit.toLowerCase().includes(q) || penyedia.toLowerCase().includes(q))
    );
  });

  return (
    <AdminFrame permission="laporan:manage" sections={SUPER_ADMIN_SECTIONS}>
      <ClayInput label="Cari laporan" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nama unit atau penyedia" />
      <FilterChips
        label="Penapis kategori"
        value={kategori}
        onChange={setKategori}
        options={[{ value: "SEMUA", label: "Semua kategori" }, ...KATEGORI_KOKU.map((k) => ({ value: k, label: k }))]}
      />
      <FilterChips
        label="Penapis status"
        value={status}
        onChange={setStatus}
        options={[{ value: "SEMUA", label: "Semua status" }, ...REPORT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))]}
      />
      <p role="status" className="text-sm text-muted">
        {data ? `${results.length} laporan` : "Memuatkan…"}
      </p>
      {data && results.length === 0 ? (
        <EmptyState icon={FileSearch} title="Tiada laporan" description="Tiada laporan sepadan dengan penapis." />
      ) : (
        <ClayCard padded={false} className="p-2">
          <ul className="flex flex-col gap-1">
            {results.map((l) => (
              <LaporanRow
                key={l.laporan_id}
                laporan={l}
                unitName={`${data?.unitNames.get(l.unit_id) ?? l.unit_id} (${l.kategori})`}
                href={`/dashboard/laporan/${l.laporan_id}`}
              />
            ))}
          </ul>
        </ClayCard>
      )}
    </AdminFrame>
  );
}
