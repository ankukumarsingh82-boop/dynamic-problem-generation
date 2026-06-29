"use client";

import type { CatalogChapter } from "@/lib/quick-worksheet/types";

export function ChapterMultiSelect({
  chapters,
  selectedIds,
  onChange,
}: {
  chapters: CatalogChapter[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id]
    );
  };

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">
        Chapters (select one or more)
      </legend>
      <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
        {chapters.map((ch) => (
          <label
            key={ch.id}
            className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-slate-50"
          >
            <input
              type="checkbox"
              className="mt-1"
              checked={selectedIds.includes(ch.id)}
              onChange={() => toggle(ch.id)}
            />
            <span className="text-sm text-slate-800">{ch.displayName}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
