import { sectionTotalMarks } from "@/lib/worksheet/section-builder";
import type { WorksheetDocument } from "@/types/worksheet";

export function worksheetTotalMarks(doc: WorksheetDocument): number {
  return doc.sections.reduce((sum, s) => sum + sectionTotalMarks(s), 0);
}

export function worksheetQuestionCount(doc: WorksheetDocument): number {
  return doc.sections.reduce((sum, s) => sum + s.questions.length, 0);
}
