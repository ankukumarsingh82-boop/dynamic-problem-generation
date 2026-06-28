import type { KbExercise } from "@/lib/kb/client";

const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function KbExerciseSelect({
  exercises,
  value,
  onChange,
  disabled,
  loading,
  chapterSelected,
}: {
  exercises: KbExercise[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
  chapterSelected: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 font-medium text-slate-700">Exercise</span>
      <select
        className={selectClass}
        value={value}
        disabled={disabled || !chapterSelected || loading}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          {!chapterSelected
            ? "Select a chapter first"
            : loading
              ? "Loading exercises…"
              : "All exercises (optional)"}
        </option>
        {exercises.map((ex) => (
          <option key={ex.exercise} value={ex.exercise}>
            {ex.exercise} ({ex.question_count} questions)
          </option>
        ))}
      </select>
    </label>
  );
}

export { selectClass as kbSelectClass };
