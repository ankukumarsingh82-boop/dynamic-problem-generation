"use client";

import Link from "next/link";
import type {
  WorksheetExportType,
  WorksheetPaperPreset,
  WorksheetPrintMeta,
} from "@/types/worksheet-export";

const EXPORT_LABELS: Record<WorksheetExportType, string> = {
  questions: "Question paper",
  "answer-key": "Answer key",
  solutions: "Solutions",
};

export function PrintControls({
  worksheetId,
  exportType,
  preset,
  meta,
  onExportTypeChange,
  onPresetChange,
  onMetaChange,
  onPrint,
}: {
  worksheetId: string;
  exportType: WorksheetExportType;
  preset: WorksheetPaperPreset;
  meta: WorksheetPrintMeta;
  onExportTypeChange: (t: WorksheetExportType) => void;
  onPresetChange: (p: WorksheetPaperPreset) => void;
  onMetaChange: (patch: Partial<WorksheetPrintMeta>) => void;
  onPrint: () => void;
}) {
  return (
    <div className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 py-4 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/teacher/worksheet/${worksheetId}`}
            className="text-sm font-medium text-brand hover:underline"
          >
            ← Back to worksheet
          </Link>
          <button
            type="button"
            onClick={onPrint}
            className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white shadow hover:opacity-90"
          >
            Print {EXPORT_LABELS[exportType]}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Paper type</span>
            <select
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={preset}
              onChange={(e) => onPresetChange(e.target.value as WorksheetPaperPreset)}
            >
              <option value="assignment">Assignment / practice</option>
              <option value="cbse">CBSE question paper</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-slate-700">Export document</span>
            <select
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={exportType}
              onChange={(e) => onExportTypeChange(e.target.value as WorksheetExportType)}
            >
              <option value="questions">Question paper (students)</option>
              <option value="answer-key">Answer key (teacher)</option>
              <option value="solutions">Solutions (teacher)</option>
            </select>
          </label>
        </div>

        {preset === "cbse" && exportType === "questions" && (
          <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
            <label className="block text-sm sm:col-span-2">
              <span className="font-medium text-slate-700">School name</span>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={meta.schoolName}
                onChange={(e) => onMetaChange({ schoolName: e.target.value })}
                placeholder="e.g. Delhi Public School"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">Exam date</span>
              <input
                type="date"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={meta.examDate}
                onChange={(e) => onMetaChange({ examDate: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">Duration</span>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={meta.duration}
                onChange={(e) => onMetaChange({ duration: e.target.value })}
                placeholder="3 hours"
              />
            </label>
          </div>
        )}

        {preset === "assignment" && exportType === "questions" && (
          <div className="flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={meta.showMarks}
                onChange={(e) => onMetaChange({ showMarks: e.target.checked })}
              />
              Show marks on questions
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={meta.includeAnswerSpace}
                onChange={(e) => onMetaChange({ includeAnswerSpace: e.target.checked })}
              />
              Include answer space
            </label>
            <label className="flex items-center gap-2">
              <span className="text-slate-600">Date:</span>
              <input
                type="date"
                className="rounded border border-slate-200 px-2 py-1"
                value={meta.examDate}
                onChange={(e) => onMetaChange({ examDate: e.target.value })}
              />
            </label>
          </div>
        )}

        <p className="text-xs text-slate-500">
          {exportType === "questions"
            ? "Student-facing document — no answers included."
            : exportType === "answer-key"
              ? "Compact answer key for grading. Keep separate from the question paper."
              : "Full worked solutions for teacher use only."}
        </p>
      </div>
    </div>
  );
}
