import type { Difficulty } from "@/generation/types";
import type { KbQuestion } from "@/lib/kb/client";
import type { WorksheetQuestionType } from "@/types/worksheet";

export interface KbBinding {
  documentId: string;
  chapterNumber: number;
}

export interface CatalogChapter {
  id: string;
  displayName: string;
  directTerms: string[];
  extendedTerms: string[];
  kbBinding?: KbBinding;
  kbAvailable?: boolean;
}

export interface ClassOption {
  level: string;
  enabled: boolean;
  label: string;
}

export type SourceTier = "direct" | "extended";

export interface PooledQuestion {
  question: KbQuestion;
  catalogChapterId: string;
  sourceTier: SourceTier;
  searchTerm: string;
}

export interface QuickWorksheetCounts {
  mcq: number;
  short_answer: number;
  long_answer: number;
  case_study: number;
}

export interface QuickWorksheetRequest {
  classLevel: string;
  chapterIds: string[];
  counts: QuickWorksheetCounts;
  difficulty: Difficulty;
}

export interface SelectedQuestion {
  snapshotId: string;
  catalogChapterId: string;
  sourceTier: SourceTier | "generated";
  questionType: WorksheetQuestionType;
  /** Original KB question before rephrase (for flowery pass) */
  pooled?: PooledQuestion;
}

export interface QuickWorksheetStats {
  kbDirect: number;
  kbExtended: number;
  kbRephrased: number;
  llmGenerated: number;
  requested: number;
  delivered: number;
}

export const COUNT_CAPS: Record<keyof QuickWorksheetCounts, number> = {
  mcq: 50,
  short_answer: 30,
  long_answer: 30,
  case_study: 10,
};

export const DIRECT_RATIO = 0.7;
