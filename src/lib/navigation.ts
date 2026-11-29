import {
  Bell,
  CalendarRange,
  ClipboardCheck,
  Download,
  FileText,
  House,
  Megaphone,
  Settings2,
  Users,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { roleHas, type Permission } from "./permissions";
import type { Role } from "./types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown when the active role has any of these. Empty = everyone. */
  anyOf: Permission[];
  /** Phase that builds the real page (shown on the placeholder). */
  fasa: number;
}

/**
 * Dashboard modules, in menu order. Role-specific work comes first so it lands in the
 * bottom nav; shared modules (Maklumat Umum, Muat Turun) come last and fall into "Lagi".
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Utama", icon: House, anyOf: [], fasa: 2 },
  { href: "/dashboard/laporan", label: "Laporan", icon: FileText, anyOf: ["laporan:fill", "laporan:manage"], fasa: 4 },
  { href: "/dashboard/semakan", label: "Semakan", icon: ClipboardCheck, anyOf: ["laporan:review", "laporan:confirm"], fasa: 4 },
  { href: "/dashboard/rancangan-tahunan", label: "Rancangan", icon: CalendarRange, anyOf: ["rancangan:fill", "laporan:review", "laporan:confirm"], fasa: 4 },
  { href: "/dashboard/ahli", label: "Ahli", icon: Users, anyOf: ["ahli:register"], fasa: 4 },
  { href: "/dashboard/admin", label: "Admin", icon: Settings2, anyOf: ["unit:manage"], fasa: 3 },
  { href: "/dashboard/super-admin", label: "Pengguna", icon: UserCog, anyOf: ["users:manage", "audit:view"], fasa: 3 },
  { href: "/dashboard/maklumat-umum", label: "Maklumat", icon: Megaphone, anyOf: ["maklumat:view"], fasa: 2 },
  { href: "/dashboard/muat-turun", label: "Muat Turun", icon: Download, anyOf: ["muat_turun:view"], fasa: 2 },
];

/** Pages reached from elsewhere (header bell), not the menu. */
export const EXTRA_PAGES: NavItem[] = [
  { href: "/dashboard/notifikasi", label: "Notifikasi", icon: Bell, anyOf: [], fasa: 4 },
];

/** Menu items visible to a role. */
export function navForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.anyOf.length === 0 || item.anyOf.some((p) => roleHas(role, p)));
}

/** True when `pathname` is this item's page or one of its sub-pages. */
export function isActivePath(item: NavItem, pathname: string): boolean {
  if (item.href === "/dashboard") return pathname === "/dashboard";
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

/** The menu or extra page that owns `pathname`, if any. */
export function findPage(pathname: string): NavItem | undefined {
  return [...NAV_ITEMS, ...EXTRA_PAGES].find((item) => isActivePath(item, pathname));
}
