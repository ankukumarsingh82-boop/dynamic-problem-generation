const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function CountInput({
  value,
  onChange,
  selectedReferenceCount,
}: {
  value: number;
  onChange: (n: number) => void;
  selectedReferenceCount?: number;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">Number of questions *</span>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="number"
          min={1}
          max={20}
          className={`${inputClass} w-28 shrink-0`}
          value={value}
          onChange={(e) => onChange(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
        />
        {selectedReferenceCount !== undefined && (
          <span className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">{selectedReferenceCount}</span> reference
            {selectedReferenceCount === 1 ? "" : "s"} selected
          </span>
        )}
      </div>
    </label>
  );
}
