import { Pencil, Trash2 } from "lucide-react";
import { ClayButton } from "@/components/ui/ClayButton";

/** Edit and delete icon buttons for a list row (44px each). */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <ClayButton variant="ghost" aria-label={`Edit ${name}`} onClick={onEdit} className="px-0">
        <Pencil aria-hidden className="size-5" />
      </ClayButton>
      <ClayButton variant="ghost" aria-label={`Padam ${name}`} onClick={onDelete} className="px-0 text-danger">
        <Trash2 aria-hidden className="size-5" />
      </ClayButton>
    </div>
  );
}
