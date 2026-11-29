"use client";

import Link from "next/link";
import { CalendarRange, FilePlus2, Lock, LockOpen, NotebookPen, Users } from "lucide-react";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import { cn } from "@/lib/utils/cn";
import { formatTarikh } from "@/lib/utils/format";
import { StatCard } from "./StatCard";
import { DashboardSection, EmptyLine, LaporanRow, QuickLinks } from "./parts";

/**
 * Penasihat: Rancangan Tahunan status for their unit (which locks or unlocks reports),
 * a shortcut to fill a meeting report, and meeting/member counts.
 */
export function PenasihatDashboard({ unitId }: { unitId: string | null }) {
  const tahun = new Date().getFullYear();

  const { data } = useAsyncData(async () => {
    if (!unitId) return null;
    const [unit, rancangan, laporan, ahli] = await Promise.all([
      repository.get("Unit_Koku", unitId),
      repository.list("Rancangan_Tahunan", (r) => r.unit_id === unitId && r.tahun === tahun),
      repository.list("Laporan_Pertemuan", (l) => l.unit_id === unitId),
      repository.list("Ahli_Unit", (a) => a.unit_id === unitId),
    ]);
    return {
      unitName: unit?.nama_unit ?? unitId,
      rancangan: rancangan[0] ?? null,
      pertemuan: laporan.filter((l) => l.status !== "DRAF").length,
      draf: laporan.filter((l) => l.status === "DRAF").length,
      ahli: ahli.length,
      terkini: [...laporan].sort((a, b) => b.tarikh.localeCompare(a.tarikh)).slice(0, 4),
    };
  }, [unitId, tahun]);

  if (!unitId) {
    return <EmptyLine>Anda belum ditetapkan kepada mana-mana unit. Sila hubungi Admin.</EmptyLine>;
  }

  const approved = data?.rancangan?.status === "DISAHKAN";

  return (
    <>
      <DashboardSection title={`Rancangan Tahunan ${tahun}`} action={{ href: "/dashboard/rancangan-tahunan", label: "Buka" }}>
        {data && (
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-2xl",
                approved ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800",
              )}
            >
              {approved ? <LockOpen aria-hidden className="size-5" /> : <Lock aria-hidden className="size-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {data.rancangan ? (
                  <ClayBadge status={data.rancangan.status} />
                ) : (
                  <ClayBadge tone="gray">Belum diisi</ClayBadge>
                )}
                {data.rancangan?.tarikh_sah && (
                  <span className="text-sm text-muted">pada {formatTarikh(data.rancangan.tarikh_sah)}</span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-muted">
                {approved
                  ? "Laporan Pertemuan dibuka untuk unit ini."
                  : "Laporan Pertemuan dikunci sehingga Rancangan Tahunan disahkan."}
              </p>
            </div>
          </div>
        )}
      </DashboardSection>

      {data &&
        (approved ? (
          <Link href="/dashboard/laporan/baru" className="clay-btn clay-btn-primary w-full">
            <FilePlus2 aria-hidden className="size-5" />
            Isi Laporan Pertemuan
          </Link>
        ) : (
          <Link href="/dashboard/rancangan-tahunan" className="clay-btn clay-btn-primary w-full">
            <CalendarRange aria-hidden className="size-5" />
            {data.rancangan ? "Lihat Rancangan Tahunan" : "Isi Rancangan Tahunan"}
          </Link>
        ))}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard
          label="Pertemuan dilaporkan"
          value={data?.pertemuan ?? null}
          hint={data?.draf ? `+ ${data.draf} draf` : undefined}
          icon={NotebookPen}
        />
        <StatCard label="Ahli unit" value={data?.ahli ?? null} icon={Users} tone="emerald" />
      </div>

      <DashboardSection title={`Laporan terkini · ${data?.unitName ?? ""}`} action={{ href: "/dashboard/laporan", label: "Semua" }}>
        {data && data.terkini.length === 0 && <EmptyLine>Belum ada laporan pertemuan.</EmptyLine>}
        <ul className="flex flex-col gap-1">
          {data?.terkini.map((l) => (
            <LaporanRow key={l.laporan_id} laporan={l} unitName={data.unitName} href={`/dashboard/laporan/${l.laporan_id}`} />
          ))}
        </ul>
      </DashboardSection>

      <QuickLinks links={[{ href: "/dashboard/ahli", label: "Daftar Ahli Unit", icon: Users }]} />
    </>
  );
}
