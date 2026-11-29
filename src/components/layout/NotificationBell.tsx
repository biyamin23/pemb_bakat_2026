"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { repository } from "@/lib/repositories";

/** Fired after notifications are marked read, so the bell recounts without a navigation. */
export const NOTIFIKASI_CHANGED = "pb:notifikasi-changed";

/** Bell with the user's unread notification count; recounts on every page change. */
export function NotificationBell() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(NOTIFIKASI_CHANGED, bump);
    return () => window.removeEventListener(NOTIFIKASI_CHANGED, bump);
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    repository
      .list("Notifikasi", (n) => n.kepada_user_id === user.user_id && !n.dibaca)
      .then((rows) => {
        if (active) setUnread(rows.length);
      });
    return () => {
      active = false;
    };
  }, [user, pathname, version]);

  const label = unread > 0 ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi";

  return (
    <Link
      href="/dashboard/notifikasi"
      aria-label={label}
      className="clay-btn clay-btn-secondary relative rounded-full p-0"
    >
      <Bell aria-hidden className="size-5" />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-xs font-bold leading-5 text-white"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
