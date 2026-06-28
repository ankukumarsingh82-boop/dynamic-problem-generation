import type { QuestionTypeFilter } from "@/generation/types";

const OPTIONS: { value: QuestionTypeFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "mcq", label: "MCQ" },
  { value: "short_answer", label: "Short answer" },
  { value: "long_answer", label: "Long answer" },
  { value: "case_study", label: "Case study" },
];

const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function QuestionTypeSelect({
  value,
  onChange,
}: {
  value: QuestionTypeFilter;
  onChange: (t: QuestionTypeFilter) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">Question type *</span>
      <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value as QuestionTypeFilter)}>
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
