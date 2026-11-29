"use client";

import { useState } from "react";
import Link from "next/link";
import { FilePlus2, FileText } from "lucide-react";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { useActor } from "@/components/auth/AuthContext";
import { LaporanRow } from "@/components/dashboard/parts";
import { ClayCard } from "@/components/ui/ClayCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPenasihat, STATUS_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { REPORT_STATUSES } from "@/lib/types";

/** Laporan Pertemuan list: a Penasihat sees their unit's reports; Super Admin sees all. */
export default function LaporanPage() {
  const actor = useActor();
  const penasihat = actor ? isPenasihat(actor.role) : false;
  const [status, setStatus] = useState("SEMUA");

  const { data } = useAsyncData(async () => {
    if (!actor) return null;
    const [laporan, units] = await Promise.all([
      repository.list("Laporan_Pertemuan", (l) => !penasihat || l.unit_id === actor.unitId),
      repository.list("Unit_Koku"),
    ]);
    return {
      laporan: laporan.sort((a, b) => b.tarikh.localeCompare(a.tarikh) || b.bil_pertemuan - a.bil_pertemuan),
      unitNames: new Map(units.map((u) => [u.unit_id, u.nama_unit])),
    };
  }, [actor?.unitId, penasihat]);

  const results = (data?.laporan ?? []).filter((l) => status === "SEMUA" || l.status === status);

  return (
    <AdminFrame permission={penasihat ? "laporan:fill" : "laporan:manage"}>
      {penasihat && (
        <Link href="/dashboard/laporan/baru" className="clay-btn clay-btn-primary self-start">
          <FilePlus2 aria-hidden className="size-5" />
          Laporan Baharu
        </Link>
      )}
      <FilterChips
        label="Penapis status"
        value={status}
        onChange={setStatus}
        options={[{ value: "SEMUA", label: "Semua" }, ...REPORT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))]}
      />
      <p role="status" className="text-sm text-muted">
        {data ? `${results.length} laporan` : "Memuatkan…"}
      </p>
      {data && results.length === 0 ? (
        <EmptyState icon={FileText} title="Tiada laporan" description={penasihat ? "Tekan Laporan Baharu untuk mula." : undefined} />
      ) : (
        <ClayCard padded={false} className="p-2">
          <ul className="flex flex-col gap-1">
            {results.map((l) => (
              <LaporanRow
                key={l.laporan_id}
                laporan={l}
                unitName={data?.unitNames.get(l.unit_id) ?? l.unit_id}
                href={`/dashboard/laporan/${l.laporan_id}`}
              />
            ))}
          </ul>
        </ClayCard>
      )}
    </AdminFrame>
  );
}
