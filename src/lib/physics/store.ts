import { randomUUID } from "crypto";
import { prisma } from "@/lib/db/prisma";
import {
  blobListPhysicsDrafts,
  blobSavePhysicsDraft,
  blobUpdatePhysicsDraftStatus,
  type PhysicsDraftReviewRow,
} from "@/lib/db/draft-blob";
import { isDatabasePersistEnabled } from "@/lib/db/persist";
import { isBlobPersistEnabled } from "@/lib/db/worksheet-blob";
import type { PhysicsGenerateResponse, PhysicsTeacherForm } from "@/physics/types";
import { shouldAutoApprove } from "@/generation/validate/mpg-scorer";
import { shouldAutoApprovePhysics } from "@/lib/physics/validate/mpg-scorer";

export const PHYSICS_DOC_PREFIX = "physics:";

export function physicsDocumentId(topicSlug: string): string {
  return `${PHYSICS_DOC_PREFIX}${topicSlug}`;
}

function buildPhysicsDraftRow(g: PhysicsGenerateResponse["generated"][number]): PhysicsDraftReviewRow {
  const autoApprove =
    g.validation.mpg_scores &&
    (shouldAutoApprovePhysics(g.validation.mpg_scores) ||
      shouldAutoApprove(g.validation.mpg_scores));

  return {
    id: randomUUID(),
    body: g.body,
    answer: g.answer,
    status: autoApprove ? "APPROVED" : "PENDING",
    difficulty: g.difficulty,
    createdAt: new Date().toISOString(),
    meta: {
      exam_tier: g.exam_tier,
      reference_label: g.reference_label,
      question_type: g.question_type,
      options: g.options,
      correct_option: g.correct_option,
    },
    validation: {
      ...g.validation,
      novelty_score: g.novelty_score,
      mutation: g.mutation,
    },
    solutionSteps: g.solution_steps,
  };
}

export async function savePhysicsGenerationSession(opts: {
  sessionId: string;
  form: PhysicsTeacherForm;
  generated: PhysicsGenerateResponse["generated"];
  referencesUsed: PhysicsGenerateResponse["referencesUsed"];
  failedCount: number;
  elapsedMs: number;
}) {
  if (!isDatabasePersistEnabled()) {
    if (!isBlobPersistEnabled()) {
      return;
    }

    for (const g of opts.generated) {
      await blobSavePhysicsDraft(buildPhysicsDraftRow(g));
    }
    return;
  }

  await prisma.generationSession.create({
    data: {
      id: opts.sessionId,
      documentId: physicsDocumentId(opts.form.topicSlug),
      chapterNumber: 0,
      difficulty: opts.form.difficulty.toUpperCase(),
      questionType: "physics",
      requestedCount: opts.form.count,
      generatedCount: opts.generated.length,
      failedCount: opts.failedCount,
      referencesJson: JSON.stringify(opts.referencesUsed),
      elapsedMs: opts.elapsedMs,
      drafts: {
        create: opts.generated.map((g) => {
          const autoApprove =
            g.validation.mpg_scores &&
            (shouldAutoApprovePhysics(g.validation.mpg_scores) ||
              shouldAutoApprove(g.validation.mpg_scores));
          return {
          documentId: physicsDocumentId(opts.form.topicSlug),
          chapterNumber: 0,
          difficulty: g.difficulty,
          questionType: "physics",
          questionTypeOut: g.question_type === "mcq" ? "mcq" : "short_answer",
          body: g.body,
          answer: g.answer,
          solutionSteps: JSON.stringify(g.solution_steps),
          concepts: JSON.stringify([g.topic, g.exam_tier, g.concept_family]),
          validationJson: JSON.stringify({
            ...g.validation,
            novelty_score: g.novelty_score,
            verification_passed: g.verification_passed,
            mutation: g.mutation,
          }),
          generationMetaJson: JSON.stringify({
            engine: g.concept_family === "wan_llm" || g.concept_family === "llm_fallback" ? "llm-wan" : "physgen-path-a",
            exam_tier: g.exam_tier,
            topic: g.topic,
            reference_id: g.reference_id,
            reference_label: g.reference_label,
            cognitive_move: g.cognitive_move,
            concept_family: g.concept_family,
            question_type: g.question_type,
            options: g.options,
            correct_option: g.correct_option,
          }),
          referenceIdsJson: JSON.stringify([g.reference_id]),
          status: autoApprove ? "APPROVED" : "PENDING",
        };
        }),
      },
    },
  });
}

export async function listPhysicsDrafts(status: "PENDING" | "APPROVED" | "REJECTED" = "PENDING") {
  if (isDatabasePersistEnabled()) {
    const drafts = await prisma.generatedQuestionDraft.findMany({
      where: {
        status,
        documentId: { startsWith: PHYSICS_DOC_PREFIX },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return drafts.map((d) => ({
      id: d.id,
      body: d.body,
      answer: d.answer,
      status: d.status,
      difficulty: d.difficulty,
      createdAt: d.createdAt.toISOString(),
      meta: JSON.parse(d.generationMetaJson) as PhysicsDraftReviewRow["meta"],
      validation: d.validationJson ? JSON.parse(d.validationJson) : null,
      solutionSteps: JSON.parse(d.solutionSteps) as string[],
    }));
  }

  if (isBlobPersistEnabled()) {
    return blobListPhysicsDrafts(status);
  }

  return [];
}

export async function updatePhysicsDraftStatus(id: string, status: "APPROVED" | "REJECTED") {
  if (isDatabasePersistEnabled()) {
    return prisma.generatedQuestionDraft.update({
      where: { id },
      data: { status },
    });
  }

  if (isBlobPersistEnabled()) {
    const updated = await blobUpdatePhysicsDraftStatus(id, status);
    if (!updated) {
      throw new Error("Draft not found");
    }
    return updated;
  }

  throw new Error("Draft storage is not configured");
}
