import type { Difficulty } from "@/generation/types";

const OPTIONS: Difficulty[] = ["EASY", "MEDIUM", "HARD", "MIXED"];

export function DifficultyPicker({
  value,
  onChange,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">Difficulty *</legend>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((d) => (
          <label
            key={d}
            className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium ${
              value === d
                ? "bg-brand text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <input
              type="radio"
              name="difficulty"
              className="sr-only"
              checked={value === d}
              onChange={() => onChange(d)}
            />
            {d === "MIXED" ? "Mixed" : d.charAt(0) + d.slice(1).toLowerCase()}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
