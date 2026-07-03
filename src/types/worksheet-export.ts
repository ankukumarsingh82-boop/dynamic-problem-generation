export type WorksheetExportType = "questions" | "answer-key" | "solutions";

export type WorksheetPaperPreset = "assignment" | "cbse";

export interface WorksheetPrintMeta {
  schoolName: string;
  examDate: string;
  duration: string;
  showMarks: boolean;
  includeAnswerSpace: boolean;
}

export const DEFAULT_PRINT_META: WorksheetPrintMeta = {
  schoolName: "",
  examDate: "",
  duration: "3 hours",
  showMarks: true,
  includeAnswerSpace: true,
};

export const CBSE_SECTION_INSTRUCTIONS: Record<string, string> = {
  "section-a": "This section has multiple choice questions. Each question carries 1 mark.",
  "section-b": "This section has short answer questions. Each question carries 2 marks.",
  "section-c": "This section has long answer questions. Each question carries 3 marks.",
};
