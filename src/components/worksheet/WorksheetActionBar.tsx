"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { WorksheetPaperPreset } from "@/types/worksheet-export";

const PRESET_LABELS: Record<WorksheetPaperPreset, string> = {
  assignment: "Assignment",
  cbse: "CBSE exam",
};

export function WorksheetActionBar({
  worksheetId,
  paperPreset,
  onPaperPresetChange,
}: {
  worksheetId: string;
  paperPreset: WorksheetPaperPreset;
  onPaperPresetChange: (p: WorksheetPaperPreset) => void;
}) {
  const router = useRouter();

  const goToPrint = (
    type: "questions" | "answer-key" | "solutions",
    options?: { auto?: boolean }
  ) => {
    const auto = options?.auto ? "&auto=1" : "";
    router.push(
      `/teacher/worksheet/${worksheetId}/print?type=${type}&preset=${paperPreset}${auto}`
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">Export worksheet</p>
          <p className="text-xs text-slate-500">
            Question paper and answer key are always separate documents.
          </p>
        </div>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">Paper type</span>
          <select
            className="mt-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={paperPreset}
            onChange={(e) => onPaperPresetChange(e.target.value as WorksheetPaperPreset)}
          >
            <option value="assignment">Assignment / practice</option>
            <option value="cbse">CBSE question paper</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => goToPrint("questions", { auto: true })}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Print question paper
        </button>
        <button
          type="button"
          onClick={() => goToPrint("answer-key", { auto: true })}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Print answer key
        </button>
        <button
          type="button"
          onClick={() => goToPrint("solutions", { auto: true })}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Print solutions
        </button>
        <Link
          href={`/teacher/worksheet/${worksheetId}/print?type=questions&preset=${paperPreset}`}
          className="ml-auto self-center text-xs text-brand hover:underline"
        >
          Preview &amp; customize ({PRESET_LABELS[paperPreset]}) →
        </Link>
      </div>
    </div>
  );
}
