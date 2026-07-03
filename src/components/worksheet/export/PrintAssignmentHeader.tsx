import type { WorksheetDocument } from "@/types/worksheet";
import type { WorksheetPrintMeta } from "@/types/worksheet-export";
import { worksheetTotalMarks } from "@/lib/worksheet/export-totals";

export function PrintAssignmentHeader({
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
    <header className="mb-6 border-b border-slate-300 pb-4 text-center">
      <h1 className="text-xl font-bold text-slate-900">{doc.title}</h1>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-slate-600">
        {doc.classLevel && <span>Class: {doc.classLevel}</span>}
        {doc.subject && <span>Subject: {doc.subject}</span>}
        <span>Date: {dateStr}</span>
        {meta.showMarks && <span>Total marks: {totalMarks}</span>}
      </div>
    </header>
  );
}
