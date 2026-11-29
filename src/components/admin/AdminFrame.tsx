"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldX } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayCard } from "@/components/ui/ClayCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { roleHas, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";

export interface SectionLink {
  href: string;
  label: string;
}

export const ADMIN_SECTIONS: SectionLink[] = [
  { href: "/dashboard/admin/unit", label: "Unit Koku" },
  { href: "/dashboard/admin/penasihat", label: "Guru Penasihat" },
  { href: "/dashboard/admin/pelajar", label: "Pelajar" },
  { href: "/dashboard/admin/pengumuman", label: "Pemakluman" },
  { href: "/dashboard/admin/takwim", label: "Takwim" },
  { href: "/dashboard/admin/borang", label: "Borang" },
];

export const SUPER_ADMIN_SECTIONS: SectionLink[] = [
  { href: "/dashboard/super-admin", label: "Pengguna" },
  { href: "/dashboard/super-admin/laporan", label: "Laporan" },
  { href: "/dashboard/super-admin/audit", label: "Audit Logs" },
];

function SectionNav({ links }: { links: readonly SectionLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Seksyen modul">
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => {
          const current = pathname === link.href;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-full px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  current ? "clay-btn-primary" : "clay-btn-secondary",
                )}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface AdminFrameProps {
  /** The active role needs this permission to see the page. */
  permission: Permission;
  sections?: readonly SectionLink[];
  children: ReactNode;
}

/**
 * Wrapper for Admin and Super Admin pages: blocks roles without the permission and shows
 * the section links. Renders nothing until signed in, so pathname hooks never run during
 * prerendering.
 */
export function AdminFrame({ permission, sections, children }: AdminFrameProps) {
  const { activeRole } = useAuth();
  if (!activeRole) return null;

  if (!roleHas(activeRole, permission)) {
    return (
      <ClayCard padded={false}>
        <EmptyState
          icon={ShieldX}
          title="Tiada akses"
          description="Peranan aktif anda tidak mempunyai akses ke modul ini."
          action={
            <Link href="/dashboard" className="clay-btn clay-btn-secondary">
              Kembali ke Utama
            </Link>
          }
        />
      </ClayCard>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {sections && <SectionNav links={sections} />}
      {children}
    </div>
  );
}
