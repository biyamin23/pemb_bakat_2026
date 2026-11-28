"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, LogOut } from "lucide-react";
import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { ClayButton } from "@/components/ui/ClayButton";
import { isActivePath, navForRole } from "@/lib/navigation";
import { cn } from "@/lib/utils/cn";
import { RoleSwitcher } from "./RoleSwitcher";

/** Left sidebar for tablet and desktop (md and up): profile card, module links, log out. */
export function Sidebar({ onLogout }: { onLogout: () => void }) {
  const { user, active, activeRole, assignments, unitNames } = useAuth();
  const pathname = usePathname();
  if (!user || !activeRole || !active) return null;

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 flex-col gap-5 overflow-y-auto p-5 md:flex">
      <div className="flex items-center gap-3 px-1">
        <span className="clay-card flex size-11 shrink-0 items-center justify-center rounded-2xl">
          <GraduationCap aria-hidden className="size-6 text-primary" />
        </span>
        <p className="font-bold leading-tight">Pembangunan Bakat MRSM</p>
      </div>

      <section aria-label="Profil" className="clay-card flex flex-col gap-3 p-4">
        <div>
          <p className="font-bold leading-snug">{user.nama}</p>
          <p className="text-sm text-muted">{user.jawatan}</p>
        </div>
        {assignments.length > 1 ? (
          <RoleSwitcher />
        ) : (
          <p className="text-sm font-semibold text-blue-800">{assignmentLabel(active, unitNames)}</p>
        )}
      </section>

      <nav aria-label="Menu utama" className="flex-1">
        <ul className="flex flex-col gap-1.5">
          {navForRole(activeRole).map((item) => {
            const current = isActivePath(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-2xl px-4 py-2.5 font-semibold focus-visible:outline-3 focus-visible:outline-primary",
                    current ? "clay-btn-primary" : "text-foreground hover:bg-surface",
                  )}
                >
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <ClayButton variant="secondary" fullWidth onClick={onLogout} icon={<LogOut aria-hidden className="size-5" />}>
        Log Keluar
      </ClayButton>
    </aside>
  );
}
