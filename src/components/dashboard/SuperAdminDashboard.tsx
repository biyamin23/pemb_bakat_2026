"use client";

import { FileText, History, UserCog, Users } from "lucide-react";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import { formatMasa } from "@/lib/utils/format";
import { StatCard } from "./StatCard";
import { DashboardSection, EmptyLine, QuickLinks } from "./parts";

async function load() {
  const [users, laporan, logs] = await Promise.all([
    repository.list("Users"),
    repository.list("Laporan_Pertemuan"),
    repository.list("Audit_Logs"),
  ]);
  const names = new Map(users.map((u) => [u.user_id, u.nama]));
  return {
    activeUsers: users.filter((u) => u.aktif).length,
    totalUsers: users.length,
    laporan: laporan.length,
    recentLogs: [...logs]
      .sort((a, b) => b.masa.localeCompare(a.masa))
      .slice(0, 5)
      .map((log) => ({ ...log, nama: (log.user_id && names.get(log.user_id)) || null })),
  };
}

/** Super Admin: users, reports, recent audit activity. */
export function SuperAdminDashboard() {
  const { data } = useAsyncData(load, []);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard
          label="Pengguna aktif"
          value={data?.activeUsers ?? null}
          hint={data ? `daripada ${data.totalUsers} pengguna` : undefined}
          icon={Users}
        />
        <StatCard label="Jumlah laporan" value={data?.laporan ?? null} icon={FileText} tone="emerald" />
      </div>

      <DashboardSection title="Aktiviti audit terkini" action={{ href: "/dashboard/super-admin", label: "Semua" }}>
        {data && data.recentLogs.length === 0 && <EmptyLine>Tiada aktiviti direkodkan.</EmptyLine>}
        <ul className="flex flex-col divide-y divide-slate-200">
          {data?.recentLogs.map((log) => (
            <li key={log.log_id} className="flex items-start gap-3 py-2.5">
              <History aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {log.aksi} <span className="font-normal text-muted">· {log.modul}</span>
                </p>
                <p className="text-sm text-muted">
                  {log.nama ?? `No Gaji ${log.no_gaji}`} — {log.butiran}
                </p>
              </div>
              <time dateTime={log.masa} className="shrink-0 text-xs text-muted">
                {formatMasa(log.masa)}
              </time>
            </li>
          ))}
        </ul>
      </DashboardSection>

      <QuickLinks links={[{ href: "/dashboard/super-admin", label: "Urus Pengguna", icon: UserCog }]} />
    </>
  );
}
