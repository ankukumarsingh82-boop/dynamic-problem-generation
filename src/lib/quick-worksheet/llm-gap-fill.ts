import { randomUUID } from "crypto";
import { analyzeExemplars } from "@/generation/analyze/exemplar-analyzer";
import { generateQuestionDraft } from "@/generation/generate/generator";
import { buildProblemRequestFromForm } from "@/generation/request/problem-request-builder";
import { buildGenerationContext } from "@/generation/retrieval/context-builder";
import type { Difficulty, TeacherGenerateForm } from "@/generation/types";
import { enrichQuestion } from "@/lib/kb/client";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";
import { resolveKbBinding } from "@/lib/quick-worksheet/kb-bindings";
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
  globalExemplars?: PooledQuestion[];
}): Promise<WorksheetQuestionSnapshot | null> {
  const pool = [...opts.exemplars, ...(opts.globalExemplars ?? [])];
  const refs = pool
    .map((p) => enrichQuestion(p.question))
    .filter((q) => q.body?.trim())
    .slice(0, 6);

  if (!refs.length) return null;

  const binding = await resolveKbBinding(opts.chapter);
  if (!binding) return null;

  const slotDifficulty =
    opts.difficulty === "MIXED"
      ? (["EASY", "MEDIUM", "HARD"] as const)[Math.floor(Math.random() * 3)]
      : opts.difficulty;

  const form: TeacherGenerateForm = {
    documentId: binding.documentId,
    chapterNumber: binding.chapterNumber,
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
    documentId: binding.documentId,
    chapterNumber: binding.chapterNumber,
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
