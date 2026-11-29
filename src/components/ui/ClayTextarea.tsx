import { useId, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils/cn";

interface ClayTextareaProps extends ComponentPropsWithoutRef<"textarea"> {
  label: string;
  error?: string;
}

/** Labelled multi-line inset field. */
export function ClayTextarea({ label, error, id, className, rows = 4, ...props }: ClayTextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = error ? `${fieldId}-error` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={cn("clay-input resize-y leading-relaxed", className)}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
