"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface ClayTab {
  id: string;
  label: string;
}

interface ClayTabsProps {
  label: string;
  tabs: readonly ClayTab[];
  value: string;
  onChange: (id: string) => void;
  children: ReactNode;
}

/**
 * Segmented tabs (WAI-ARIA tab pattern): arrow keys, Home and End move between tabs.
 * Labels wrap rather than scroll so three tabs fit at 375px.
 */
export function ClayTabs({ label, tabs, value, onChange, children }: ClayTabsProps) {
  const baseId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label={label}
        className="grid gap-1 rounded-3xl bg-input p-1.5 shadow-[var(--shadow-inset)]"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === value;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                "min-h-11 rounded-2xl px-2 py-2 text-sm font-semibold leading-tight focus-visible:outline-3 focus-visible:outline-primary",
                selected ? "bg-surface text-foreground shadow-[var(--shadow-clay-sm)]" : "text-muted",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${value}`} tabIndex={0} className="focus-visible:outline-3 focus-visible:outline-primary rounded-3xl">
        {children}
      </div>
    </div>
  );
}
