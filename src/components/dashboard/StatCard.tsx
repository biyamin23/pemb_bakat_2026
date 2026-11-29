import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  label: string;
  /** null while loading. */
  value: string | number | null;
  icon: LucideIcon;
  hint?: string;
  tone?: "blue" | "amber" | "emerald" | "coral";
}

const TONES = {
  blue: "bg-blue-100 text-blue-800",
  amber: "bg-amber-100 text-amber-800",
  emerald: "bg-emerald-100 text-emerald-800",
  coral: "bg-red-100 text-red-800",
};

/** KPI tile: icon, big number, label. */
export function StatCard({ label, value, icon: Icon, hint, tone = "blue" }: StatCardProps) {
  return (
    <div className="clay-card flex items-center gap-4 p-4">
      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", TONES[tone])}>
        <Icon aria-hidden className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-tight tabular-nums">{value ?? "…"}</p>
        <p className="text-sm font-medium text-muted">{label}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
