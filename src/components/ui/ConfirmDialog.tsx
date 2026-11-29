"use client";

import type { ReactNode } from "react";
import { ClayButton } from "./ClayButton";
import { ClayModal } from "./ClayModal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  /** Danger styling for destructive actions. */
  danger?: boolean;
}

/** Yes/no confirmation before a destructive or important action. */
export function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel, busy, danger }: ConfirmDialogProps) {
  return (
    <ClayModal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onCancel} disabled={busy}>
            Batal
          </ClayButton>
          <ClayButton variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </ClayButton>
        </>
      }
    >
      <div className="text-sm leading-relaxed">{children}</div>
    </ClayModal>
  );
}
