"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Construction, ShieldX } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayCard } from "@/components/ui/ClayCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { EXTRA_PAGES, findPage, navForRole } from "@/lib/navigation";

/**
 * Placeholder for modules not built yet, rendered by app/dashboard/[...modul]. Shows
 * the build phase, or "Tiada akses" when the active role cannot use the module.
 */
export function ModulePlaceholder() {
  const pathname = usePathname();
  const { activeRole } = useAuth();
  const page = findPage(pathname);
  if (!activeRole) return null;

  const allowed =
    page && (EXTRA_PAGES.includes(page) || navForRole(activeRole).some((item) => item.href === page.href));

  const backLink = (
    <Link href="/dashboard" className="clay-btn clay-btn-secondary">
      Kembali ke Utama
    </Link>
  );

  return (
    <ClayCard as="section" padded={false}>
      {allowed ? (
        <EmptyState
          icon={Construction}
          title={`Modul ${page.label}`}
          description={`Modul ini akan dibina dalam Fasa ${page.fasa}.`}
          action={backLink}
        />
      ) : (
        <EmptyState
          icon={ShieldX}
          title={page ? "Tiada akses" : "Halaman tidak dijumpai"}
          description={
            page ? "Peranan aktif anda tidak mempunyai akses ke modul ini." : "Semak semula pautan yang digunakan."
          }
          action={backLink}
        />
      )}
    </ClayCard>
  );
}
