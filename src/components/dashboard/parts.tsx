import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayCard } from "@/components/ui/ClayCard";
import type { LaporanPertemuan } from "@/lib/types";
import { formatTarikh } from "@/lib/utils/format";

/** Card with an h2 title and optional action link on the right. */
export function DashboardSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <ClayCard as="section" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {action && (
          <Link
            href={action.href}
            className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-blue-700 focus-visible:outline-3 focus-visible:outline-primary"
          >
            {action.label}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
      {children}
    </ClayCard>
  );
}

export interface QuickLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Grid of large tappable shortcut links. */
export function QuickLinks({ links }: { links: readonly QuickLink[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {links.map(({ href, label, icon: Icon }) => (
        <li key={href}>
          <Link
            href={href}
            className="clay-btn-secondary flex min-h-14 items-center gap-3 rounded-2xl px-4 font-semibold focus-visible:outline-3 focus-visible:outline-primary"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-800">
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="flex-1">{label}</span>
            <ChevronRight aria-hidden className="size-5 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One report in a list: Bil., unit, date and status. */
export function LaporanRow({ laporan, unitName, href }: { laporan: LaporanPertemuan; unitName: string; href: string }) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-input focus-visible:outline-3 focus-visible:outline-primary"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">
            Bil. {laporan.bil_pertemuan} · {unitName}
          </span>
          <span className="block text-sm text-muted">{formatTarikh(laporan.tarikh)}</span>
        </span>
        <ClayBadge status={laporan.status} />
      </Link>
    </li>
  );
}

/** Muted one-line message for an empty list inside a section. */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-input px-4 py-3 text-sm text-muted">{children}</p>;
}
