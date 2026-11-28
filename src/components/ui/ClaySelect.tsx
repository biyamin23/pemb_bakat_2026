import { useId, type ComponentPropsWithoutRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ClaySelectOption {
  value: string;
  label: string;
}

interface ClaySelectProps extends ComponentPropsWithoutRef<"select"> {
  label: string;
  options: readonly ClaySelectOption[];
  placeholder?: string;
  error?: string;
}

/** Native select (best on mobile) styled as an inset clay field. */
export function ClaySelect({
  label,
  options,
  placeholder,
  error,
  id,
  className,
  ...props
}: ClaySelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={cn("clay-input appearance-none pr-11", className)}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted"
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
