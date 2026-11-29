"use client";

import { CalendarRange, ClipboardCheck, FileCheck2, Hourglass, Percent } from "lucide-react";
import { ReminderPanel } from "@/components/semakan/ReminderPanel";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import { StatCard } from "./StatCard";
import { QuickLinks } from "./parts";

async function load() {
  const [laporan, kehadiran] = await Promise.all([repository.list("Laporan_Pertemuan"), repository.list("Kehadiran")]);

  // Attendance over every submitted report (anything but DRAF).
  const submitted = new Set(laporan.filter((l) => l.status !== "DRAF").map((l) => l.laporan_id));
  const rows = kehadiran.filter((k) => submitted.has(k.laporan_id));
  const ahli = rows.reduce((sum, k) => sum + k.jumlah_ahli, 0);
  const hadir = rows.reduce((sum, k) => sum + k.jumlah_hadir, 0);

  return {
    menunggu: laporan.filter((l) => l.status === "DISEMAK").length,
    disahkan: laporan.filter((l) => l.status === "DISAHKAN").length,
    kehadiran: ahli > 0 ? Math.round((hadir / ahli) * 100) : null,
  };
}

/** TPPB and Ketua Penyelaras: approval KPIs; Ketua Penyelaras also sends review reminders. */
export function PengesahDashboard({ withReminders }: { withReminders: boolean }) {
  const { data } = useAsyncData(load, []);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Menunggu pengesahan" value={data?.menunggu ?? null} icon={Hourglass} tone="amber" />
        <StatCard label="Sudah disahkan" value={data?.disahkan ?? null} icon={FileCheck2} tone="emerald" />
        <StatCard
          label="Purata kehadiran"
          value={data ? (data.kehadiran === null ? "–" : `${data.kehadiran}%`) : null}
          hint="Semua laporan yang dihantar"
          icon={Percent}
        />
      </div>

      {withReminders && <ReminderPanel />}

      <QuickLinks
        links={[
          { href: "/dashboard/semakan", label: "Sahkan Laporan", icon: ClipboardCheck },
          { href: "/dashboard/rancangan-tahunan", label: "Rancangan Tahunan", icon: CalendarRange },
        ]}
      />
    </>
  );
}
