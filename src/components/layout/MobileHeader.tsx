"use client";

import { usePathname } from "next/navigation";
import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { findPage } from "@/lib/navigation";
import { NotificationBell } from "./NotificationBell";
import { RoleSwitcher } from "./RoleSwitcher";

/**
 * Sticky top bar with the page title (the page's h1) and the bell. On mobile it also shows
 * the system name and active role, or the Role/Unit Switcher for multi-role users.
 * On tablet/desktop the sidebar carries the profile and switcher.
 */
export function MobileHeader() {
  const { active, assignments, unitNames } = useAuth();
  const pathname = usePathname();
  const pageTitle = findPage(pathname)?.label ?? "Utama";
  const multiRole = assignments.length > 1;

  return (
    <header className="sticky top-0 z-30 bg-background/90 px-4 pb-3 pt-3 backdrop-blur md:px-8 md:pt-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-muted md:hidden">
            Pembangunan Bakat MRSM
            {!multiRole && active && <> · {assignmentLabel(active, unitNames)}</>}
          </p>
          <h1 className="truncate text-xl font-bold md:text-2xl">{pageTitle}</h1>
        </div>
        <NotificationBell />
      </div>
      {multiRole && <RoleSwitcher className="mt-3 md:hidden" />}
    </header>
  );
}
