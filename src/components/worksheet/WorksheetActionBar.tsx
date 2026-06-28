"use client";

export function WorksheetActionBar({
  showAnswerKey,
  onToggleAnswerKey,
  onPrint,
}: {
  showAnswerKey: boolean;
  onToggleAnswerKey: () => void;
  onPrint: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onToggleAnswerKey}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {showAnswerKey ? "Hide Answer Key" : "Answer Key"}
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Print
        </button>
      </div>
    </div>
  );
}
