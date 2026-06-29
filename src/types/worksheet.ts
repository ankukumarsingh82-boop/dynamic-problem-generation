export type WorksheetQuestionSource = "kb" | "generated";

export type WorksheetQuestionType = "mcq" | "short_answer" | "long_answer" | "case_study";

export interface WorksheetQuestionOption {
  key: string;
  text: string;
}

export interface WorksheetQuestionSubPart {
  questionNumber?: string;
  body: string;
  questionType?: WorksheetQuestionType;
  options?: WorksheetQuestionOption[];
  correctOption?: string;
  answer?: string;
}

export interface WorksheetQuestionMeta {
  documentId?: string;
  chapterNumber?: number;
  sourceBook?: string;
  questionNumber?: string;
  catalogChapterId?: string;
  sourceTier?: "direct" | "extended";
  rephrased?: boolean;
}

/** Normalized question shape used in cart and worksheet creation. */
export interface WorksheetQuestionSnapshot {
  id: string;
  source: WorksheetQuestionSource;
  body: string;
  questionType: WorksheetQuestionType;
  options?: WorksheetQuestionOption[];
  correctOption?: string;
  answer?: string;
  solutionSteps?: string[];
  marks?: number;
  casePassage?: string;
  subQuestions?: WorksheetQuestionSubPart[];
  meta: WorksheetQuestionMeta;
}

/** Stored per question inside worksheet sections (original + optional edits). */
export interface WorksheetQuestionItem {
  id: string;
  source: WorksheetQuestionSource;
  originalContent: WorksheetQuestionSnapshot;
  editedContent?: WorksheetQuestionSnapshot;
  marks: number;
  order: number;
}

export interface WorksheetSection {
  id: string;
  label: string;
  marksPerQuestion: number;
  questions: WorksheetQuestionItem[];
}

export interface WorksheetDocument {
  id: string;
  title: string;
  classLevel?: string | null;
  subject?: string | null;
  instructions?: string | null;
  sections: WorksheetSection[];
  createdAt: string;
  updatedAt: string;
}

export function displayQuestionContent(item: WorksheetQuestionItem): WorksheetQuestionSnapshot {
  return item.editedContent ?? item.originalContent;
}
