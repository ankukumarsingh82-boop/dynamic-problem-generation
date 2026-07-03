import { prisma } from "@/lib/db/prisma";
import { isDatabasePersistEnabled } from "@/lib/db/persist";
import { PHYSICS_DOC_PREFIX } from "@/lib/physics/store";
import type { GeneratedQuestionDraft, TeacherGenerateForm } from "@/generation/types";
import { shouldAutoApprove } from "@/generation/validate/mpg-scorer";
import type { KbQuestionEnriched } from "@/generation/types";

export type MathDraftReviewRow = {
  id: string;
  body: string;
  answer: string;
  status: string;
  difficulty: string;
  createdAt: string;
  questionType: string;
  options: { key: string; text: string }[] | null;
  correctOption: string | null;
  solutionSteps: string[];
  documentId: string;
  chapterNumber: number;
  validation: Record<string, unknown> | null;
};

function formatMathDraftForReview(
  d: Awaited<ReturnType<typeof prisma.generatedQuestionDraft.findMany>>[number]
): MathDraftReviewRow {
  return {
    id: d.id,
    body: d.body,
    answer: d.answer,
    status: d.status,
    difficulty: d.difficulty,
    createdAt: d.createdAt.toISOString(),
    questionType: d.questionTypeOut,
    options: d.options ? (JSON.parse(d.options) as { key: string; text: string }[]) : null,
    correctOption: d.correctOption,
    solutionSteps: JSON.parse(d.solutionSteps) as string[],
    documentId: d.documentId,
    chapterNumber: d.chapterNumber,
    validation: d.validationJson ? (JSON.parse(d.validationJson) as Record<string, unknown>) : null,
  };
}

export { prisma };

export async function saveGenerationSession(opts: {
  sessionId: string;
  form: TeacherGenerateForm;
  referencesUsed: KbQuestionEnriched[];
  generated: GeneratedQuestionDraft[];
  failedCount: number;
  elapsedMs: number;
}) {
  if (!isDatabasePersistEnabled()) {
    return;
  }

  await prisma.generationSession.create({
    data: {
      id: opts.sessionId,
      documentId: opts.form.documentId,
      chapterNumber: opts.form.chapterNumber,
      difficulty: opts.form.difficulty,
      questionType: opts.form.questionType,
      requestedCount: opts.form.count,
      generatedCount: opts.generated.length,
      failedCount: opts.failedCount,
      referencesJson: JSON.stringify(opts.referencesUsed),
      elapsedMs: opts.elapsedMs,
    },
  });

  for (const g of opts.generated) {
    const autoApprove =
      g.validation.mpg_scores && shouldAutoApprove(g.validation.mpg_scores);

    await prisma.generatedQuestionDraft.create({
      data: {
        sessionId: opts.sessionId,
        status: autoApprove ? "APPROVED" : "PENDING",
        documentId: opts.form.documentId,
        chapterNumber: opts.form.chapterNumber,
        difficulty: g.difficulty,
        questionType: opts.form.questionType,
        body: g.body,
        latexBody: g.latex_body,
        questionTypeOut: g.question_type,
        options: g.options ? JSON.stringify(g.options) : null,
        correctOption: g.correct_option,
        answer: g.answer,
        solutionSteps: JSON.stringify(g.solution_steps),
        hints: JSON.stringify(g.hints),
        concepts: JSON.stringify(g.concepts),
        bloomLevel: g.bloom_level,
        commonErrorCodes: JSON.stringify(g.common_error_codes),
        validationJson: JSON.stringify(g.validation),
        generationMetaJson: JSON.stringify(g.generation_meta),
        referenceIdsJson: JSON.stringify(g.generation_meta.referenceQuestionIds),
      },
    });
  }
}

export async function listDrafts(status?: "PENDING" | "APPROVED" | "REJECTED") {
  const drafts = await prisma.generatedQuestionDraft.findMany({
    where: {
      ...(status ? { status } : {}),
      NOT: { documentId: { startsWith: PHYSICS_DOC_PREFIX } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return drafts.map(formatMathDraftForReview);
}

export async function updateDraftStatus(
  id: string,
  status: "APPROVED" | "REJECTED" | "PENDING",
  teacherNotes?: string,
  body?: string
) {
  return prisma.generatedQuestionDraft.update({
    where: { id },
    data: {
      status,
      teacherNotes,
      ...(body ? { body } : {}),
    },
  });
}
