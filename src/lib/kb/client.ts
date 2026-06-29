/**
 * Server-side Curriculum KB client — reads from Supabase Postgres via KB_DATABASE_URL.
 */

import {
  dbBookDocumentExists,
  dbGetQuestion,
  dbGetQuestionTheory,
  dbGetTheoryBlocks,
  dbListBooks,
  dbListBooksWithChapters,
  dbListChapters,
  dbListExercises,
  dbListQuestions,
  dbSearchChunks,
  dbSearchQuestions,
  dbSearchTheory,
} from "@/lib/kb/db-adapter";

export interface KbBook {
  document_id: string;
  source_book: string;
  class_level: string | number;
  subject: string;
  page_count: number;
}

export interface KbBookWithChapters extends KbBook {
  chapters: KbChapter[];
}

export interface KbChapter {
  chapter_number: number;
  question_count: number;
  chapter_name?: string;
}

export interface KbExercise {
  exercise: string;
  question_count: number;
}

export interface KbQuestionOption {
  key: string;
  text: string;
}

export interface KbQuestionSubPart {
  question_id?: string;
  question_number?: string;
  question_type?: string;
  body?: string;
  latex_body?: string | null;
  options?: KbQuestionOption[];
  correct_option?: string | null;
  answer?: string | null;
  marks?: number | null;
}

export interface KbQuestion {
  question_number: string;
  page_number: number;
  exercise: string;
  body: string;
  image_url?: string | null;
  question_id?: string;
  question_type?: string;
  difficulty?: string;
  concepts?: string[] | unknown;
  options?: KbQuestionOption[];
  correct_option?: string | null;
  answer?: string | null;
  solution_steps?: string[] | unknown;
  latex_body?: string | null;
  case_passage?: string | null;
  sub_questions?: KbQuestionSubPart[];
  source_book?: string;
  bloom_level?: string;
}

export interface ListQuestionsParams {
  documentId: string;
  chapterNumber?: number;
  exercise?: string;
  questionFrom?: number;
  questionTo?: number;
  pageNumber?: number;
  pageFrom?: number;
  pageTo?: number;
  limit?: number;
  offset?: number;
}

export interface SearchQuestionsParams {
  query: string;
  query_embedding?: number[];
  document_id?: string;
  class_level?: string;
  subject?: string;
  chapter_number?: number;
  difficulty?: string;
  limit?: number;
}

export class KbApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "KbApiError";
  }
}

export async function listBooks(options?: { verifiedOnly?: boolean }): Promise<KbBook[]> {
  return dbListBooks(options);
}

export async function listChapters(
  documentId: string,
  options?: { includeEmpty?: boolean }
): Promise<KbChapter[]> {
  return dbListChapters(documentId, options);
}

export async function listExercises(
  documentId: string,
  chapterNumber: number
): Promise<KbExercise[]> {
  return dbListExercises(documentId, chapterNumber);
}

export async function listBooksWithChapters(): Promise<KbBookWithChapters[]> {
  return dbListBooksWithChapters();
}

export async function listQuestions(params: ListQuestionsParams): Promise<KbQuestion[]> {
  return dbListQuestions(params);
}

export async function getQuestion(questionId: string): Promise<KbQuestion> {
  return dbGetQuestion(questionId);
}

export async function getQuestionTheory(questionId: string): Promise<{ items?: unknown[] }> {
  return dbGetQuestionTheory(questionId);
}

export async function searchQuestions(body: SearchQuestionsParams) {
  return dbSearchQuestions(body);
}

export async function searchTheory(body: Record<string, unknown>) {
  return dbSearchTheory(body);
}

export async function searchChunks(body: Record<string, unknown>) {
  return dbSearchChunks(body);
}

export async function getTheoryBlocks(documentId: string, chapterNumber: number) {
  return dbGetTheoryBlocks(documentId, chapterNumber);
}

export function enrichQuestion(q: KbQuestion): import("@/generation/types").KbQuestionEnriched {
  const concepts = Array.isArray(q.concepts)
    ? (q.concepts as string[])
    : typeof q.concepts === "string"
      ? [q.concepts]
      : [];
  const steps = Array.isArray(q.solution_steps) ? (q.solution_steps as string[]) : [];

  return {
    question_id: q.question_id,
    question_number: q.question_number,
    page_number: q.page_number,
    exercise: q.exercise,
    body: q.body,
    question_type: q.question_type,
    difficulty: q.difficulty,
    concepts,
    options: q.options,
    answer: q.answer,
    solution_steps: steps,
    source_book: q.source_book,
  };
}

export function filterQuestions(
  questions: KbQuestion[],
  difficulty: string,
  questionType: string
): KbQuestion[] {
  return questions.filter((q) => {
    if (difficulty !== "MIXED" && q.difficulty && q.difficulty.toUpperCase() !== difficulty) {
      return false;
    }
    if (questionType !== "all" && q.question_type && q.question_type !== questionType) {
      return false;
    }
    return true;
  });
}

export function pickReferences(
  questions: KbQuestion[],
  count: number,
  pinnedIds?: string[]
): KbQuestion[] {
  const pinned = pinnedIds?.length
    ? questions.filter((q) => q.question_id && pinnedIds.includes(q.question_id))
    : [];

  const pool = questions.filter((q) => !pinned.some((p) => p.question_id === q.question_id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const need = Math.max(2, Math.min(4, count)) - pinned.length;
  return [...pinned.slice(0, 3), ...shuffled.slice(0, Math.max(0, need))];
}

/** @deprecated HTTP KB API removed — always true when document row exists. */
export async function bookDocumentExists(documentId: string): Promise<boolean> {
  return dbBookDocumentExists(documentId);
}
