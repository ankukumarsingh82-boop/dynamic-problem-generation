import type { WorksheetDocument } from "@/types/worksheet";
import type { WorksheetPrintMeta } from "@/types/worksheet-export";
import { worksheetTotalMarks } from "@/lib/worksheet/export-totals";

export function PrintCbseHeader({
  doc,
  meta,
}: {
  doc: WorksheetDocument;
  meta: WorksheetPrintMeta;
}) {
  const totalMarks = worksheetTotalMarks(doc);
  const dateStr =
    meta.examDate ||
    new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  return (
    <header className="mb-6 border-2 border-slate-800 pb-4">
      {meta.schoolName && (
        <p className="text-center text-lg font-bold uppercase tracking-wide text-slate-900">
          {meta.schoolName}
        </p>
      )}
      <p className="mt-1 text-center text-base font-semibold text-slate-800">
        {doc.title}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-700">
        <p>
          <span className="font-medium">Subject:</span> {doc.subject ?? "Mathematics"}
        </p>
        <p>
          <span className="font-medium">Class:</span> {doc.classLevel ?? "—"}
        </p>
        <p>
          <span className="font-medium">Date:</span> {dateStr}
        </p>
        <p>
          <span className="font-medium">Time:</span> {meta.duration}
        </p>
        <p>
          <span className="font-medium">Maximum Marks:</span> {totalMarks}
        </p>
        <p>
          <span className="font-medium">Roll No.:</span> _______________
        </p>
      </div>
      <p className="mt-3 text-center text-xs font-medium uppercase tracking-wide text-slate-600">
        General Instructions
      </p>
      <ul className="mt-1 list-inside list-disc text-xs text-slate-600">
        <li>All questions are compulsory.</li>
        <li>Read each question carefully before attempting.</li>
        <li>Marks for each question are indicated against it.</li>
      </ul>
    </header>
  );
}
