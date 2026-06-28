import type { GeneratedQuestionDraft } from "@/generation/types";
import type { KbQuestion } from "@/lib/kb/client";
import type {
  WorksheetQuestionSnapshot,
  WorksheetQuestionType,
} from "@/types/worksheet";

function normalizeQuestionType(raw?: string): WorksheetQuestionType {
  const t = (raw ?? "short_answer").toLowerCase().replace(/-/g, "_");
  if (t === "mcq") return "mcq";
  if (t === "short_answer" || t === "short") return "short_answer";
  if (t === "case_study") return "case_study";
  if (t === "long_answer" || t === "long") return "long_answer";
  return "short_answer";
}

export function kbQuestionCartId(questionId: string): string {
  return `kb:${questionId}`;
}

export function generatedQuestionCartId(sessionId: string, index: number): string {
  return `gen:${sessionId}:${index}`;
}

export function fromKbQuestion(
  q: KbQuestion,
  ctx: { documentId: string; chapterNumber: number }
): WorksheetQuestionSnapshot | null {
  const questionId = q.question_id;
  if (!questionId) return null;

  const body = (q.body || q.latex_body || "").trim();
  if (!body) return null;

  return {
    id: kbQuestionCartId(questionId),
    source: "kb",
    body,
    questionType: normalizeQuestionType(q.question_type),
    options: q.options?.map((o) => ({ key: o.key, text: o.text })),
    correctOption: q.correct_option ?? undefined,
    answer: q.answer ?? undefined,
    solutionSteps: Array.isArray(q.solution_steps)
      ? (q.solution_steps as string[])
      : undefined,
    meta: {
      documentId: ctx.documentId,
      chapterNumber: ctx.chapterNumber,
      sourceBook: q.source_book,
      questionNumber: q.question_number,
    },
  };
}

export function fromGeneratedDraft(
  q: GeneratedQuestionDraft,
  sessionId: string,
  index: number
): WorksheetQuestionSnapshot {
  return {
    id: generatedQuestionCartId(sessionId, index),
    source: "generated",
    body: q.body,
    questionType: normalizeQuestionType(q.question_type),
    options: q.options?.map((o) => ({ key: o.key, text: o.text })),
    correctOption: q.correct_option,
    answer: q.answer,
    solutionSteps: q.solution_steps,
    meta: {
      questionNumber: String(index + 1),
    },
  };
}

export function autoWorksheetTitle(questions: WorksheetQuestionSnapshot[]): string {
  const books = [
    ...new Set(questions.map((q) => q.meta.sourceBook).filter(Boolean)),
  ] as string[];
  if (books.length > 0) {
    return books.slice(0, 2).join(", ");
  }
  const chapters = [
    ...new Set(
      questions
        .map((q) =>
          q.meta.chapterNumber != null ? `Chapter ${q.meta.chapterNumber}` : null
        )
        .filter(Boolean)
    ),
  ] as string[];
  if (chapters.length > 0) {
    return chapters.join(", ");
  }
  return "Maths Worksheet";
}
