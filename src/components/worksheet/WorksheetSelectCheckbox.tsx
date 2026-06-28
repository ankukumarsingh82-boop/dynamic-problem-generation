"use client";

import { useWorksheetCart } from "@/context/WorksheetCartContext";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export function WorksheetSelectCheckbox({
  snapshot,
}: {
  snapshot: WorksheetQuestionSnapshot | null;
}) {
  const { isSelected, toggle } = useWorksheetCart();

  if (!snapshot) return null;

  const checked = isSelected(snapshot.id);

  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-brand">
      <input
        type="checkbox"
        checked={checked}
        onChange={() => toggle(snapshot)}
        className="rounded border-slate-300"
      />
      {checked ? "In worksheet" : "Add to worksheet"}
    </label>
  );
}
