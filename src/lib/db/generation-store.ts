import { randomUUID } from "crypto";
import { prisma } from "@/lib/db/prisma";
import {
  blobListMathDrafts,
  blobSaveMathDraft,
  blobUpdateMathDraftStatus,
  type MathDraftReviewRow,
} from "@/lib/db/draft-blob";
import { isDatabasePersistEnabled } from "@/lib/db/persist";
import { isBlobPersistEnabled } from "@/lib/db/worksheet-blob";
import { PHYSICS_DOC_PREFIX } from "@/lib/physics/store";
import type { GeneratedQuestionDraft, TeacherGenerateForm } from "@/generation/types";
import { shouldAutoApprove } from "@/generation/validate/mpg-scorer";
import type { KbQuestionEnriched } from "@/generation/types";

export type { MathDraftReviewRow };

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

function buildMathDraftRow(opts: {
  id: string;
  sessionId: string;
  form: TeacherGenerateForm;
  draft: GeneratedQuestionDraft;
  status: "PENDING" | "APPROVED";
}): MathDraftReviewRow {
  const g = opts.draft;
  return {
    id: opts.id,
    body: g.body,
    answer: g.answer,
    status: opts.status,
    difficulty: g.difficulty,
    createdAt: new Date().toISOString(),
    questionType: g.question_type,
    options: g.options ?? null,
    correctOption: g.correct_option ?? null,
    solutionSteps: g.solution_steps,
    documentId: opts.form.documentId,
    chapterNumber: opts.form.chapterNumber,
    validation: g.validation as Record<string, unknown>,
  };
}

export async function saveGenerationSession(opts: {
  sessionId: string;
  form: TeacherGenerateForm;
  referencesUsed: KbQuestionEnriched[];
  generated: GeneratedQuestionDraft[];
  failedCount: number;
  elapsedMs: number;
}) {
  if (!isDatabasePersistEnabled()) {
    if (!isBlobPersistEnabled()) {
      return;
    }

    for (const g of opts.generated) {
      const autoApprove =
        g.validation.mpg_scores && shouldAutoApprove(g.validation.mpg_scores);
      await blobSaveMathDraft(
        buildMathDraftRow({
          id: randomUUID(),
          sessionId: opts.sessionId,
          form: opts.form,
          draft: g,
          status: autoApprove ? "APPROVED" : "PENDING",
        })
      );
    }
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
  if (isDatabasePersistEnabled()) {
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

  if (isBlobPersistEnabled()) {
    return blobListMathDrafts(status);
  }

  return [];
}

export async function updateDraftStatus(
  id: string,
  status: "APPROVED" | "REJECTED" | "PENDING",
  teacherNotes?: string,
  body?: string
) {
  if (isDatabasePersistEnabled()) {
    return prisma.generatedQuestionDraft.update({
      where: { id },
      data: {
        status,
        teacherNotes,
        ...(body ? { body } : {}),
      },
    });
  }

  if (isBlobPersistEnabled()) {
    const updated = await blobUpdateMathDraftStatus(id, status);
    if (!updated) {
      throw new Error("Draft not found");
    }
    return updated;
  }

  throw new Error("Draft storage is not configured");
}
