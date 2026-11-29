"use client";

import { useState } from "react";
import { BellRing, Check } from "lucide-react";
import { useActor } from "@/components/auth/AuthContext";
import { DashboardSection, EmptyLine } from "@/components/dashboard/parts";
import { ClayButton } from "@/components/ui/ClayButton";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPenyelaras, KATEGORI_LABELS, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { KategoriKoku, User } from "@/lib/types";
import { sendReminder } from "@/lib/actions";
import { reminderSentToday } from "@/lib/workflow";

interface Pending {
  penyelaras: User;
  kategori: KategoriKoku;
  count: number;
  sentToday: boolean;
}

/** Ketua Penyelaras: Penyelaras with reports still DIHANTAR, and a reminder button (once a day each). */
export function ReminderPanel() {
  const actor = useActor();
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState<string | null>(null);

  const { data, reload } = useAsyncData(async () => {
    if (!actor) return [];
    const [laporan, roles, users] = await Promise.all([
      repository.list("Laporan_Pertemuan", (l) => l.status === "DIHANTAR"),
      repository.list("User_Roles", (r) => isPenyelaras(r.role)),
      repository.list("Users", (u) => u.aktif),
    ]);
    const byId = new Map(users.map((u) => [u.user_id, u]));
    const pending: Pending[] = [];
    for (const role of roles) {
      const kategori = roleKategori(role.role)!;
      const penyelaras = byId.get(role.user_id);
      const count = laporan.filter((l) => l.kategori === kategori).length;
      if (penyelaras && count > 0) {
        pending.push({ penyelaras, kategori, count, sentToday: await reminderSentToday(actor.user.user_id, penyelaras.user_id) });
      }
    }
    return pending;
  }, [actor?.user.user_id]);

  async function remind(item: Pending) {
    if (!actor) return;
    const key = `${item.penyelaras.user_id}-${item.kategori}`;
    setSending(key);
    setError(undefined);
    try {
      await sendReminder(actor, item.penyelaras, item.kategori, item.count);
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(null);
    reload();
  }

  return (
    <DashboardSection title="Penyelaras belum menyemak">
      {data && data.length === 0 && <EmptyLine>Semua laporan yang dihantar telah disemak.</EmptyLine>}
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {data?.map((item) => {
          const key = `${item.penyelaras.user_id}-${item.kategori}`;
          return (
            <li key={key} className="flex flex-col gap-3 rounded-2xl bg-input p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.penyelaras.nama}</p>
                <p className="text-sm text-muted">
                  {KATEGORI_LABELS[item.kategori]} · {item.count} laporan menunggu semakan
                </p>
              </div>
              <ClayButton
                variant={item.sentToday ? "secondary" : "primary"}
                disabled={item.sentToday}
                loading={sending === key}
                onClick={() => remind(item)}
                icon={item.sentToday ? <Check aria-hidden className="size-5" /> : <BellRing aria-hidden className="size-5" />}
              >
                {item.sentToday ? "Dihantar hari ini" : "Hantar peringatan"}
              </ClayButton>
            </li>
          );
        })}
      </ul>
    </DashboardSection>
  );
}
