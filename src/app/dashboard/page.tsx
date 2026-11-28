"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { ClayCard } from "@/components/ui/ClayCard";
import { navForRole } from "@/lib/navigation";

/** Dashboard home. Phase 2 adds the role-specific widgets; for now it greets and lists modules. */
export default function DashboardPage() {
  const { user, active, activeRole, unitNames } = useAuth();
  if (!user || !active || !activeRole) return null;

  const modules = navForRole(activeRole).filter((item) => item.href !== "/dashboard");

  return (
    <div className="flex flex-col gap-5">
      <ClayCard as="section" aria-labelledby="welcome-title">
        <p className="text-sm text-muted">Selamat datang,</p>
        <h2 id="welcome-title" className="text-lg font-bold">
          {user.nama}
        </h2>
        <p className="mt-2 inline-flex rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-800">
          {assignmentLabel(active, unitNames)}
        </p>
      </ClayCard>

      <section aria-labelledby="modules-title" className="flex flex-col gap-3">
        <h2 id="modules-title" className="text-base font-bold">
          Modul anda
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="clay-card flex min-h-16 items-center gap-4 p-4 focus-visible:outline-3 focus-visible:outline-primary"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-800">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="flex-1 font-semibold">{item.label}</span>
                  <ChevronRight aria-hidden className="size-5 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
