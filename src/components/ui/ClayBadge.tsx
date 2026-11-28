import type { ReactNode } from "react";
import { STATUS_LABELS } from "@/lib/permissions";
import type { ReportStatus } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export type BadgeTone = "gray" | "blue" | "amber" | "emerald" | "coral";

/** Dark text on a light tint; every pair is above 4.5:1. */
const TONES: Record<BadgeTone, string> = {
  gray: "bg-slate-200 text-slate-700",
  blue: "bg-blue-100 text-blue-800",
  amber: "bg-amber-100 text-amber-800",
  emerald: "bg-emerald-100 text-emerald-800",
  coral: "bg-red-100 text-red-800",
};

const STATUS_TONES: Record<ReportStatus, BadgeTone> = {
  DRAF: "gray",
  DIHANTAR: "blue",
  DISEMAK: "amber",
  DISAHKAN: "emerald",
  PERLU_PEMBETULAN: "coral",
};

type ClayBadgeProps =
  | { status: ReportStatus; tone?: never; children?: never; className?: string }
  | { status?: never; tone?: BadgeTone; children: ReactNode; className?: string };

/** Pill badge. Pass `status` for a report status, or `tone` + children for anything else. */
export function ClayBadge({ status, tone, children, className }: ClayBadgeProps) {
  const resolvedTone = status ? STATUS_TONES[status] : (tone ?? "gray");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
        TONES[resolvedTone],
        className,
      )}
    >
      {status ? STATUS_LABELS[status] : children}
    </span>
  );
}
