"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ClayModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/**
 * Modal built on the native <dialog> (focus trap, Escape and inert background for free).
 * Slides up as a bottom sheet on mobile and centres on wider screens.
 */
export function ClayModal({ open, onClose, title, children, footer, className }: ClayModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // Clicking the backdrop (the dialog element itself) closes it.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "clay-card m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-b-none p-0 text-foreground",
        "backdrop:bg-slate-900/40 sm:m-auto sm:max-w-lg sm:rounded-3xl",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="clay-btn clay-btn-secondary rounded-full p-0"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="px-5 py-4">{children}</div>
      {footer && (
        <div className="flex flex-col-reverse gap-3 px-5 pb-5 sm:flex-row sm:justify-end">
          {footer}
        </div>
      )}
    </dialog>
  );
}
