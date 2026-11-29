"use client";

import { Boxes, FileUp, GraduationCap, School, UserCheck, UserPlus } from "lucide-react";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPenasihat, KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { KATEGORI_KOKU } from "@/lib/types";
import { StatCard } from "./StatCard";
import { DashboardSection, QuickLinks } from "./parts";

async function load() {
  const [units, pelajar, roles] = await Promise.all([
    repository.list("Unit_Koku", (u) => u.status === "AKTIF"),
    repository.list("Pelajar", (p) => p.aktif),
    repository.list("User_Roles"),
  ]);
  return {
    unitsByKategori: Object.fromEntries(KATEGORI_KOKU.map((k) => [k, units.filter((u) => u.kategori === k).length])),
    pelajar: pelajar.length,
    penasihat: new Set(roles.filter((r) => isPenasihat(r.role)).map((r) => r.user_id)).size,
  };
}

/** Admin: active units per category, students, advisers, registration shortcuts. */
export function AdminDashboard() {
  const { data } = useAsyncData(load, []);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard label="Pelajar berdaftar (aktif)" value={data?.pelajar ?? null} icon={GraduationCap} />
        <StatCard label="Guru penasihat" value={data?.penasihat ?? null} icon={UserCheck} tone="emerald" />
      </div>

      <DashboardSection title="Unit koku aktif" action={{ href: "/dashboard/admin/unit", label: "Urus" }}>
        <dl className="grid grid-cols-2 gap-3">
          {KATEGORI_KOKU.map((k) => (
            <div key={k} className="rounded-2xl bg-input px-4 py-3">
              <dt className="text-sm text-muted">{KATEGORI_LABELS[k]}</dt>
              <dd className="text-2xl font-bold tabular-nums">{data?.unitsByKategori[k] ?? "…"}</dd>
            </div>
          ))}
        </dl>
      </DashboardSection>

      <QuickLinks
        links={[
          { href: "/dashboard/admin/pelajar", label: "Daftar Pelajar", icon: UserPlus },
          { href: "/dashboard/admin/pelajar#import", label: "Import CSV/Excel", icon: FileUp },
          { href: "/dashboard/admin/unit", label: "Unit Koku", icon: Boxes },
          { href: "/dashboard/admin/penasihat", label: "Guru Penasihat", icon: School },
        ]}
      />
    </>
  );
}
