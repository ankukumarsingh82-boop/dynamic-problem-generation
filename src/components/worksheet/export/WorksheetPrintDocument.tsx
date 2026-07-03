import type { WorksheetDocument } from "@/types/worksheet";
import type {
  WorksheetExportType,
  WorksheetPaperPreset,
  WorksheetPrintMeta,
} from "@/types/worksheet-export";
import { PrintAssignmentHeader } from "./PrintAssignmentHeader";
import { PrintAnswerKey } from "./PrintAnswerKey";
import { PrintCbseHeader } from "./PrintCbseHeader";
import { PrintQuestionPaper } from "./PrintQuestionPaper";
import { PrintSolutions } from "./PrintSolutions";

export function WorksheetPrintDocument({
  doc,
  exportType,
  preset,
  meta,
}: {
  doc: WorksheetDocument;
  exportType: WorksheetExportType;
  preset: WorksheetPaperPreset;
  meta: WorksheetPrintMeta;
}) {
  if (exportType === "answer-key") {
    return <PrintAnswerKey doc={doc} preset={preset} />;
  }

  if (exportType === "solutions") {
    return <PrintSolutions doc={doc} preset={preset} />;
  }

  return (
    <>
      {preset === "cbse" ? (
        <PrintCbseHeader doc={doc} meta={meta} />
      ) : (
        <PrintAssignmentHeader doc={doc} meta={meta} />
      )}

      {doc.instructions && (
        <div className="mb-6 rounded border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          <p className="font-medium text-slate-800">Instructions</p>
          <p className="mt-1">{doc.instructions}</p>
        </div>
      )}

      <PrintQuestionPaper sections={doc.sections} preset={preset} meta={meta} />
    </>
  );
}
