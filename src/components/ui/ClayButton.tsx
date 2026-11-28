import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "clay-btn-primary",
  secondary: "clay-btn-secondary",
  danger: "clay-btn-secondary text-danger",
  // blue-700 rather than --primary: --primary is just under 4.5:1 on light surfaces
  ghost: "text-blue-700 hover:bg-surface/70",
};

interface ClayButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: Variant;
  fullWidth?: boolean;
  loading?: boolean;
  icon?: ReactNode;
}

/** Button with a 44px minimum touch target. `loading` disables it and shows a spinner. */
export function ClayButton({
  variant = "primary",
  fullWidth,
  loading,
  icon,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ClayButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn("clay-btn", VARIANTS[variant], fullWidth && "w-full", className)}
      {...props}
    >
      {loading ? <Loader2 aria-hidden className="size-5 animate-spin" /> : icon}
      {children}
    </button>
  );
}
