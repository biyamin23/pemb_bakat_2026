"use client";

import { ClipboardCheck, Inbox, RotateCcw, UserPlus } from "lucide-react";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { KategoriKoku } from "@/lib/types";
import { StatCard } from "./StatCard";
import { DashboardSection, EmptyLine, LaporanRow, QuickLinks } from "./parts";

/** Penyelaras: reports waiting for review in their category only. */
export function PenyelarasDashboard({ kategori }: { kategori: KategoriKoku }) {
  const { data } = useAsyncData(async () => {
    const [laporan, units] = await Promise.all([
      repository.list("Laporan_Pertemuan", (l) => l.kategori === kategori),
      repository.list("Unit_Koku"),
    ]);
    return {
      menunggu: laporan
        .filter((l) => l.status === "DIHANTAR")
        .sort((a, b) => a.tarikh.localeCompare(b.tarikh)),
      pembetulan: laporan.filter((l) => l.status === "PERLU_PEMBETULAN").length,
      unitNames: new Map(units.map((u) => [u.unit_id, u.nama_unit])),
    };
  }, [kategori]);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard label="Menunggu semakan" value={data?.menunggu.length ?? null} icon={Inbox} tone="amber" />
        <StatCard label="Dipulangkan untuk pembetulan" value={data?.pembetulan ?? null} icon={RotateCcw} tone="coral" />
      </div>

      <DashboardSection
        title={`Menunggu semakan · ${KATEGORI_LABELS[kategori]}`}
        action={{ href: "/dashboard/semakan", label: "Semua" }}
      >
        {data && data.menunggu.length === 0 && <EmptyLine>Tiada laporan menunggu semakan.</EmptyLine>}
        <ul className="flex flex-col gap-1">
          {data?.menunggu.map((l) => (
            <LaporanRow
              key={l.laporan_id}
              laporan={l}
              unitName={data.unitNames.get(l.unit_id) ?? l.unit_id}
              href={`/dashboard/semakan/${l.laporan_id}`}
            />
          ))}
        </ul>
      </DashboardSection>

      <QuickLinks
        links={[
          { href: "/dashboard/semakan", label: "Semak Laporan", icon: ClipboardCheck },
          { href: "/dashboard/ahli", label: "Daftar Ahli", icon: UserPlus },
        ]}
      />
    </>
  );
}
