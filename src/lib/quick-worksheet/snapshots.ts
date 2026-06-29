import type { KbQuestion } from "@/lib/kb/client";
import { kbQuestionCartId } from "@/lib/worksheet/normalize";
import type { PooledQuestion, SourceTier } from "@/lib/quick-worksheet/types";
import type {
  WorksheetQuestionSnapshot,
  WorksheetQuestionType,
} from "@/types/worksheet";
import { normalizeKbQuestionType } from "@/lib/quick-worksheet/search-pools";

export function pooledToSnapshot(
  pooled: PooledQuestion,
  opts?: { rephrasedBody?: string }
): WorksheetQuestionSnapshot | null {
  const q = pooled.question;
  const questionId = q.question_id;
  if (!questionId) return null;

  let body = (q.body || q.latex_body || "").trim();
  if (!body && q.case_passage) body = q.case_passage.trim();
  if (!body) return null;

  if (opts?.rephrasedBody) body = opts.rephrasedBody;

  const questionType = normalizeKbQuestionType(q.question_type);

  const snapshot: WorksheetQuestionSnapshot = {
    id: kbQuestionCartId(questionId),
    source: "kb",
    body,
    questionType,
    options: q.options?.map((o) => ({ key: o.key, text: o.text })),
    correctOption: q.correct_option ?? undefined,
    answer: q.answer ?? undefined,
    solutionSteps: Array.isArray(q.solution_steps)
      ? (q.solution_steps as string[])
      : undefined,
    meta: {
      sourceBook: q.source_book,
      questionNumber: q.question_number,
      catalogChapterId: pooled.catalogChapterId,
      sourceTier: pooled.sourceTier,
      rephrased: Boolean(opts?.rephrasedBody),
    },
  };

  if (questionType === "case_study") {
    if (q.case_passage) snapshot.casePassage = q.case_passage;
    if (q.sub_questions?.length) {
      snapshot.subQuestions = q.sub_questions.map((sq) => ({
        questionNumber: sq.question_number,
        body: sq.body ?? "",
        questionType: normalizeKbQuestionType(sq.question_type),
        options: sq.options?.map((o) => ({ key: o.key, text: o.text })),
        correctOption: sq.correct_option ?? undefined,
        answer: sq.answer ?? undefined,
      }));
    }
  }

  return snapshot;
}

export function mergeCaseStudyBody(q: KbQuestion): string {
  const parts = [q.case_passage, q.body, q.latex_body].filter(Boolean);
  return parts.join("\n\n").trim();
}
