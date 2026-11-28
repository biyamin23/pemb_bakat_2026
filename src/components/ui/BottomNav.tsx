"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, LogOut } from "lucide-react";
import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayModal } from "@/components/ui/ClayModal";
import { isActivePath, navForRole } from "@/lib/navigation";
import { cn } from "@/lib/utils/cn";

const PRIMARY_COUNT = 4;

/**
 * Mobile bottom navigation (below md). The first four modules of the active role are tabs;
 * "Lagi" opens a sheet with the rest, the profile and Log Keluar.
 */
export function BottomNav({ onLogout }: { onLogout: () => void }) {
  const { user, active, activeRole, unitNames } = useAuth();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  if (!user || !activeRole || !active) return null;

  const items = navForRole(activeRole);
  const primary = items.slice(0, PRIMARY_COUNT);
  const more = items.slice(PRIMARY_COUNT);
  const moreActive = more.some((item) => isActivePath(item, pathname));

  const tabClass = (current: boolean) =>
    cn(
      "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-xs font-semibold tracking-tight focus-visible:outline-3 focus-visible:outline-primary",
      current ? "bg-blue-100 text-blue-800" : "text-muted",
    );

  return (
    <>
      <nav
        aria-label="Menu utama"
        className="clay-card fixed inset-x-2 bottom-2 z-30 rounded-3xl px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden"
      >
        <ul className="grid grid-cols-5 gap-0.5">
          {primary.map((item) => {
            const current = isActivePath(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={current ? "page" : undefined} className={tabClass(current)}>
                  <Icon aria-hidden className="size-6" />
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li className="col-start-5">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setMoreOpen(true)}
              className={cn(tabClass(moreActive), "w-full")}
            >
              <Ellipsis aria-hidden className="size-6" />
              <span>Lagi</span>
            </button>
          </li>
        </ul>
      </nav>

      <ClayModal open={moreOpen} onClose={() => setMoreOpen(false)} title="Menu">
        <div className="flex flex-col gap-4">
          <div>
            <p className="font-bold">{user.nama}</p>
            <p className="text-sm text-muted">{assignmentLabel(active, unitNames)}</p>
          </div>
          {more.length > 0 && (
            <ul className="flex flex-col gap-2">
              {more.map((item) => {
                const current = isActivePath(item, pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-2xl px-4 font-semibold focus-visible:outline-3 focus-visible:outline-primary",
                        current ? "bg-blue-100 text-blue-800" : "clay-btn-secondary",
                      )}
                    >
                      <Icon aria-hidden className="size-5" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <ClayButton
            variant="danger"
            fullWidth
            icon={<LogOut aria-hidden className="size-5" />}
            onClick={() => {
              setMoreOpen(false);
              onLogout();
            }}
          >
            Log Keluar
          </ClayButton>
        </div>
      </ClayModal>
    </>
  );
}
