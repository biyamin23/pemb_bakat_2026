"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronsUpDown } from "lucide-react";
import { assignmentLabel, useAuth } from "@/components/auth/AuthContext";
import { ClayModal } from "@/components/ui/ClayModal";
import { isActivePath, navForRole } from "@/lib/navigation";
import { cn } from "@/lib/utils/cn";

/**
 * Lets a multi-role user change the role/unit they act as, without logging out.
 * Renders nothing for single-role users. If the current page is not available to the
 * new role, it returns to the dashboard home.
 */
export function RoleSwitcher({ className }: { className?: string }) {
  const { assignments, active, unitNames, switchAssignment } = useAuth();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  if (assignments.length < 2 || !active) return null;

  function choose(assignmentId: string) {
    const next = assignments.find((a) => a.assignment_id === assignmentId);
    setOpen(false);
    if (!next || next.assignment_id === active?.assignment_id) return;
    switchAssignment(assignmentId);
    if (!navForRole(next.role).some((item) => isActivePath(item, pathname))) router.push("/dashboard");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn(
          "flex min-h-11 w-full items-center gap-2 rounded-2xl bg-input px-3 py-2 text-left shadow-[var(--shadow-inset)] focus-visible:outline-3 focus-visible:outline-primary",
          className,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-muted">Peranan aktif</span>
          <span className="block truncate text-sm font-semibold">{assignmentLabel(active, unitNames)}</span>
        </span>
        <ChevronsUpDown aria-hidden className="size-5 shrink-0 text-muted" />
        <span className="sr-only">Tukar peranan</span>
      </button>

      <ClayModal open={open} onClose={() => setOpen(false)} title="Tukar Peranan">
        <ul className="flex flex-col gap-2">
          {assignments.map((assignment) => {
            const selected = assignment.assignment_id === active.assignment_id;
            return (
              <li key={assignment.assignment_id}>
                <button
                  type="button"
                  aria-current={selected || undefined}
                  onClick={() => choose(assignment.assignment_id)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-primary",
                    selected ? "bg-blue-100 text-blue-800" : "clay-btn-secondary",
                  )}
                >
                  <span className="flex-1">{assignmentLabel(assignment, unitNames)}</span>
                  {selected && <Check aria-hidden className="size-5 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      </ClayModal>
    </>
  );
}
