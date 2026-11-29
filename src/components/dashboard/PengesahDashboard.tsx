"use client";

import { useState } from "react";
import { BellRing, Check, ClipboardCheck, FileCheck2, Hourglass, Percent } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayButton } from "@/components/ui/ClayButton";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { KategoriKoku, User } from "@/lib/types";
import { StatCard } from "./StatCard";
import { DashboardSection, EmptyLine, QuickLinks } from "./parts";

interface Pending {
  penyelaras: User;
  kategori: KategoriKoku;
  count: number;
}

async function load() {
  const [laporan, kehadiran, roles, users] = await Promise.all([
    repository.list("Laporan_Pertemuan"),
    repository.list("Kehadiran"),
    repository.list("User_Roles"),
    repository.list("Users", (u) => u.aktif),
  ]);

  // Attendance over every submitted report (anything but DRAF).
  const submitted = new Set(laporan.filter((l) => l.status !== "DRAF").map((l) => l.laporan_id));
  const rows = kehadiran.filter((k) => submitted.has(k.laporan_id));
  const ahli = rows.reduce((sum, k) => sum + k.jumlah_ahli, 0);
  const hadir = rows.reduce((sum, k) => sum + k.jumlah_hadir, 0);

  // Penyelaras whose category still has reports waiting for review (DIHANTAR).
  const usersById = new Map(users.map((u) => [u.user_id, u]));
  const pending: Pending[] = [];
  for (const role of roles) {
    const kategori = roleKategori(role.role);
    const penyelaras = usersById.get(role.user_id);
    if (!kategori || !role.role.startsWith("PENYELARAS_") || !penyelaras) continue;
    const count = laporan.filter((l) => l.kategori === kategori && l.status === "DIHANTAR").length;
    if (count > 0) pending.push({ penyelaras, kategori, count });
  }

  return {
    menunggu: laporan.filter((l) => l.status === "DISEMAK").length,
    disahkan: laporan.filter((l) => l.status === "DISAHKAN").length,
    kehadiran: ahli > 0 ? Math.round((hadir / ahli) * 100) : null,
    pending,
  };
}

/** TPPB and Ketua Penyelaras: approval KPIs; Ketua Penyelaras also sends review reminders. */
export function PengesahDashboard({ withReminders }: { withReminders: boolean }) {
  const { user } = useAuth();
  const { data } = useAsyncData(load, []);
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState<string | null>(null);

  async function remind(item: Pending) {
    if (!user) return;
    const key = `${item.penyelaras.user_id}-${item.kategori}`;
    setSending(key);
    const mesej = `Peringatan: ${item.count} laporan ${KATEGORI_LABELS[item.kategori]} masih menunggu semakan anda.`;
    await repository.create("Notifikasi", {
      kepada_user_id: item.penyelaras.user_id,
      dari_user_id: user.user_id,
      mesej,
      dibaca: false,
      tarikh: new Date().toISOString(),
    });
    await repository.create("Audit_Logs", {
      user_id: user.user_id,
      no_gaji: user.no_gaji,
      aksi: "HANTAR_PERINGATAN",
      modul: "NOTIFIKASI",
      butiran: `Kepada ${item.penyelaras.nama} (${item.kategori}, ${item.count} laporan)`,
      masa: new Date().toISOString(),
    });
    setSent((prev) => new Set(prev).add(key));
    setSending(null);
  }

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

      {withReminders && (
        <DashboardSection title="Penyelaras belum menyemak">
          {data && data.pending.length === 0 && <EmptyLine>Semua laporan yang dihantar telah disemak.</EmptyLine>}
          <ul className="flex flex-col gap-3">
            {data?.pending.map((item) => {
              const key = `${item.penyelaras.user_id}-${item.kategori}`;
              const done = sent.has(key);
              return (
                <li key={key} className="flex flex-col gap-3 rounded-2xl bg-input p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.penyelaras.nama}</p>
                    <p className="text-sm text-muted">
                      {KATEGORI_LABELS[item.kategori]} · {item.count} laporan menunggu semakan
                    </p>
                  </div>
                  <ClayButton
                    variant={done ? "secondary" : "primary"}
                    disabled={done}
                    loading={sending === key}
                    onClick={() => remind(item)}
                    icon={
                      done ? <Check aria-hidden className="size-5" /> : <BellRing aria-hidden className="size-5" />
                    }
                  >
                    {done ? "Peringatan dihantar" : "Hantar peringatan"}
                  </ClayButton>
                </li>
              );
            })}
          </ul>
        </DashboardSection>
      )}

      <QuickLinks links={[{ href: "/dashboard/semakan", label: "Sahkan Laporan", icon: ClipboardCheck }]} />
    </>
  );
}
