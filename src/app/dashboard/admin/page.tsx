"use client";

import { Boxes, CalendarDays, FileText, GraduationCap, Megaphone, School } from "lucide-react";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { QuickLinks } from "@/components/dashboard/parts";

/** Admin hub: entry points to each master-data section. */
export default function AdminPage() {
  return (
    <AdminFrame permission="unit:manage">
      <QuickLinks
        links={[
          { href: "/dashboard/admin/unit", label: "Unit Koku (BB, KP, SP, SKP)", icon: Boxes },
          { href: "/dashboard/admin/penasihat", label: "Guru Penasihat", icon: School },
          { href: "/dashboard/admin/pelajar", label: "Pelajar & Import Pukal", icon: GraduationCap },
          { href: "/dashboard/admin/pengumuman", label: "Pemakluman", icon: Megaphone },
          { href: "/dashboard/admin/takwim", label: "Takwim Koku", icon: CalendarDays },
          { href: "/dashboard/admin/borang", label: "Borang Muat Turun", icon: FileText },
        ]}
      />
    </AdminFrame>
  );
}
