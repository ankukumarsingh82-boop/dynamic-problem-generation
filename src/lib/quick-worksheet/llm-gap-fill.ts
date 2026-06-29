import { randomUUID } from "crypto";
import { analyzeExemplars } from "@/generation/analyze/exemplar-analyzer";
import { generateQuestionDraft } from "@/generation/generate/generator";
import { buildProblemRequestFromForm } from "@/generation/request/problem-request-builder";
import { buildGenerationContext } from "@/generation/retrieval/context-builder";
import type { Difficulty, TeacherGenerateForm } from "@/generation/types";
import { listBooks } from "@/lib/kb/client";
import { enrichQuestion } from "@/lib/kb/client";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";
import { classLevelToKb } from "@/lib/quick-worksheet/chapter-catalog";
import type { PooledQuestion } from "@/lib/quick-worksheet/types";
import type { WorksheetQuestionType } from "@/types/worksheet";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

const TYPE_TO_FILTER: Record<
  WorksheetQuestionType,
  TeacherGenerateForm["questionType"]
> = {
  mcq: "mcq",
  short_answer: "short_answer",
  long_answer: "long_answer",
  case_study: "case_study",
};

export async function generateGapFillQuestion(opts: {
  chapter: CatalogChapter;
  classLevel: string;
  questionType: WorksheetQuestionType;
  difficulty: Difficulty;
  exemplars: PooledQuestion[];
}): Promise<WorksheetQuestionSnapshot | null> {
  const refs = opts.exemplars
    .map((p) => enrichQuestion(p.question))
    .filter((q) => q.body?.trim())
    .slice(0, 6);

  if (!refs.length) return null;

  const books = await listBooks();
  const kbClass = classLevelToKb(opts.classLevel);
  const book =
    books.find((b) => String(b.class_level).toLowerCase() === kbClass) ?? books[0];
  if (!book) return null;

  const slotDifficulty =
    opts.difficulty === "MIXED"
      ? (["EASY", "MEDIUM", "HARD"] as const)[Math.floor(Math.random() * 3)]
      : opts.difficulty;

  const form: TeacherGenerateForm = {
    documentId: book.document_id,
    chapterNumber: 1,
    difficulty: slotDifficulty,
    questionType: TYPE_TO_FILTER[opts.questionType],
    count: 1,
  };

  const knowledgePoints = [
    opts.chapter.displayName,
    ...opts.chapter.extendedTerms,
    ...opts.chapter.directTerms,
  ].slice(0, 4);

  const ctx = await buildGenerationContext({
    documentId: book.document_id,
    chapterNumber: 1,
    form,
    referenceQuestions: refs,
    queryHint: opts.chapter.displayName,
  });

  const problemRequest = buildProblemRequestFromForm(form, knowledgePoints);
  const pattern = analyzeExemplars(refs);

  try {
    const draft = await generateQuestionDraft({ ctx, problemRequest, pattern });
    const id = `qw:${randomUUID()}`;
    return {
      id,
      source: "generated",
      body: draft.body,
      questionType: opts.questionType,
      options: draft.options?.map((o) => ({ key: o.key, text: o.text })),
      correctOption: draft.correct_option ?? undefined,
      answer: draft.answer,
      solutionSteps: draft.solution_steps,
      meta: {
        catalogChapterId: opts.chapter.id,
        sourceBook: opts.chapter.displayName,
        questionNumber: "generated",
      },
    };
  } catch {
    return null;
  }
}
