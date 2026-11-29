"use client";

import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { PenasihatDashboard } from "@/components/dashboard/PenasihatDashboard";
import { PengesahDashboard } from "@/components/dashboard/PengesahDashboard";
import { PenyelarasDashboard } from "@/components/dashboard/PenyelarasDashboard";
import { SuperAdminDashboard } from "@/components/dashboard/SuperAdminDashboard";
import { ClayCard } from "@/components/ui/ClayCard";
import { isPenasihat, isPenyelaras, roleKategori } from "@/lib/permissions";
import type { UserRole } from "@/lib/types";

function RoleDashboard({ assignment }: { assignment: UserRole }) {
  const { role } = assignment;
  if (role === "SUPER_ADMIN") return <SuperAdminDashboard />;
  if (role === "ADMIN") return <AdminDashboard />;
  if (role === "TPPB") return <PengesahDashboard withReminders={false} />;
  if (role === "KETUA_PENYELARAS") return <PengesahDashboard withReminders />;
  if (isPenyelaras(role)) return <PenyelarasDashboard kategori={roleKategori(role)!} />;
  if (isPenasihat(role)) return <PenasihatDashboard unitId={assignment.unit_id} />;
  return null;
}

/** Dashboard home: greeting plus the view for the active role. */
export default function DashboardPage() {
  const { user, active, unitNames } = useAuth();
  if (!user || !active) return null;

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

      {/* Keyed so switching role remounts the view and reloads its data. */}
      <RoleDashboard key={active.assignment_id} assignment={active} />
    </div>
  );
}
