"use client";

import { COUNT_CAPS, type QuickWorksheetCounts } from "@/lib/quick-worksheet/types";

const FIELDS: { key: keyof QuickWorksheetCounts; label: string }[] = [
  { key: "mcq", label: "MCQ" },
  { key: "short_answer", label: "Short Answer" },
  { key: "long_answer", label: "Long Answer" },
  { key: "case_study", label: "Case Study" },
];

export function QuestionTypeCounts({
  counts,
  onChange,
}: {
  counts: QuickWorksheetCounts;
  onChange: (counts: QuickWorksheetCounts) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">
        Number of questions per type
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label }) => (
          <label key={key} className="block text-sm text-slate-600">
            {label}{" "}
            <span className="text-xs text-slate-400">(max {COUNT_CAPS[key]})</span>
            <input
              type="number"
              min={0}
              max={COUNT_CAPS[key]}
              value={counts[key]}
              onChange={(e) => {
                const n = Math.min(
                  COUNT_CAPS[key],
                  Math.max(0, parseInt(e.target.value, 10) || 0)
                );
                onChange({ ...counts, [key]: n });
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
