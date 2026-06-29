"use client";

import type { ClassOption } from "@/lib/quick-worksheet/types";

export function ClassSelectRow({
  classes,
  value,
  onChange,
}: {
  classes: ClassOption[];
  value: string;
  onChange: (level: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">Class</legend>
      <div className="flex flex-wrap gap-2">
        {classes.map((c) => (
          <button
            key={c.level}
            type="button"
            disabled={!c.enabled}
            title={c.enabled ? undefined : "Coming soon"}
            onClick={() => c.enabled && onChange(c.level)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              value === c.level
                ? "bg-brand text-white"
                : c.enabled
                  ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  : "cursor-not-allowed bg-slate-50 text-slate-400"
            }`}
          >
            {c.label}
            {!c.enabled && (
              <span className="ml-1 text-xs opacity-70">(soon)</span>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
