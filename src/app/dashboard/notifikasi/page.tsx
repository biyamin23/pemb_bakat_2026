"use client";

import { useEffect } from "react";
import { BellOff, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { NOTIFIKASI_CHANGED } from "@/components/layout/NotificationBell";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import { cn } from "@/lib/utils/cn";
import { formatMasa } from "@/lib/utils/format";

/** The signed-in user's in-app notifications, newest first. Opening the page marks them read. */
export default function NotifikasiPage() {
  const { user } = useAuth();
  const { data, reload } = useAsyncData(async () => {
    if (!user) return null;
    const [notifs, users] = await Promise.all([
      repository.list("Notifikasi", (n) => n.kepada_user_id === user.user_id),
      repository.list("Users"),
    ]);
    const names = new Map(users.map((u) => [u.user_id, u.nama]));
    return notifs
      .sort((a, b) => b.tarikh.localeCompare(a.tarikh))
      .map((n) => ({ ...n, dari: names.get(n.dari_user_id) ?? "Sistem" }));
  }, [user?.user_id]);

  // Mark everything shown as read once it has been displayed (the unread dots stay for this visit).
  useEffect(() => {
    const unread = data?.filter((n) => !n.dibaca) ?? [];
    if (unread.length === 0) return;
    Promise.all(unread.map((n) => repository.update("Notifikasi", n.notif_id, { dibaca: true })))
      .then(() => window.dispatchEvent(new Event(NOTIFIKASI_CHANGED)))
      .catch(() => undefined); // still unread next time; nothing for the user to do
  }, [data]);

  const unreadCount = data?.filter((n) => !n.dibaca).length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {data ? `${data.length} notifikasi · ${unreadCount} baharu` : "Memuatkan…"}
        </p>
        <ClayButton variant="ghost" icon={<RefreshCw aria-hidden className="size-5" />} onClick={reload}>
          Muat semula
        </ClayButton>
      </div>
      {data && data.length === 0 ? (
        <EmptyState icon={BellOff} title="Tiada notifikasi" />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {data?.map((n) => (
              <li key={n.notif_id} className={cn("flex items-start gap-3 px-4 py-3", !n.dibaca && "bg-blue-50")}>
                <span aria-hidden className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.dibaca ? "bg-transparent" : "bg-blue-700")} />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm", !n.dibaca && "font-semibold")}>
                    {!n.dibaca && <span className="sr-only">Baharu: </span>}
                    {n.mesej}
                  </p>
                  <p className="text-xs text-muted">
                    {n.dari} · <time dateTime={n.tarikh}>{formatMasa(n.tarikh)}</time>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </ClayCard>
      )}
    </div>
  );
}
