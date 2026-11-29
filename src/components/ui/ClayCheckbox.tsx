import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils/cn";

interface ClayCheckboxProps extends Omit<ComponentPropsWithoutRef<"input">, "type"> {
  label: string;
  description?: string;
}

/** Native checkbox in a 44px-tall tappable row. */
export function ClayCheckbox({ label, description, className, ...props }: ClayCheckboxProps) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-1", className)}>
      <input type="checkbox" className="size-5 shrink-0 accent-[var(--primary-to)]" {...props} />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
    </label>
  );
}
