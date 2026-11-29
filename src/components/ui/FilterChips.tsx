import { cn } from "@/lib/utils/cn";

export interface ChipOption {
  value: string;
  label: string;
}

interface FilterChipsProps {
  label: string;
  options: readonly ChipOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Single-choice filter as a wrapping row of toggle buttons (44px tall). */
export function FilterChips({ label, options, value, onChange, className }: FilterChipsProps) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-11 rounded-full px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
              selected ? "clay-btn-primary" : "clay-btn-secondary",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
