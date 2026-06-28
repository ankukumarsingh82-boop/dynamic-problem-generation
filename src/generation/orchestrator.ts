import { analyzeExemplars } from "@/generation/analyze/exemplar-analyzer";
import { generateQuestionDraft } from "@/generation/generate/generator";
import { buildProblemRequestFromExemplars, violatesMcqContract } from "@/generation/request/problem-request-from-exemplars";
import { buildProblemRequest } from "@/generation/request/problem-request-builder";
import {
  buildGenerationContext,
  extractKnowledgePoints,
} from "@/generation/retrieval/context-builder";
import type {
  GenerateResponse,
  GeneratedQuestionDraft,
  TeacherGenerateForm,
  VedoraUnfilledSlot,
} from "@/generation/types";
import { isNearDuplicate, isNearDuplicateSession } from "@/generation/validate/duplicate-check";
import { shouldAutoApprove } from "@/generation/validate/mpg-scorer";
import { validateAndRefineDraft } from "@/generation/validate/router";
import {
  listQuestions,
} from "@/lib/kb/client";
import { buildReferencePool } from "@/lib/references/reference-pool";
import { saveGenerationSession } from "@/lib/db/generation-store";
import { v4 as uuidv4 } from "uuid";

const MAX_RETRIES = parseInt(process.env.GENERATION_MAX_RETRIES ?? "2", 10);

export async function generateFromTeacherForm(
  form: TeacherGenerateForm
): Promise<GenerateResponse> {
  const start = Date.now();
  const sessionId = uuidv4();

  const allQuestions = await listQuestions({
    documentId: form.documentId,
    chapterNumber: form.chapterNumber,
    limit: 100,
  });

  const references = buildReferencePool({
    kbQuestions: allQuestions,
    uploadedReferences: form.uploadedReferences,
    difficulty: form.difficulty === "MIXED" ? "MIXED" : form.difficulty,
    questionType: form.questionType,
    generateCount: form.count,
    pinnedReferenceIds: form.pinnedReferenceIds,
  });

  if (!references.length) {
    throw new Error(
      "No reference questions found. Select a chapter with KB questions and/or upload a worksheet."
    );
  }

  const ctx = await buildGenerationContext({
    documentId: form.documentId,
    chapterNumber: form.chapterNumber,
    form,
    referenceQuestions: references.map((r) => ({
      question_number: r.question_number,
      page_number: r.page_number,
      exercise: r.exercise,
      body: r.body,
      question_id: r.question_id,
      question_type: r.question_type,
      difficulty: r.difficulty,
      concepts: r.concepts,
      options: r.options,
      answer: r.answer,
      solution_steps: r.solution_steps,
      source_book: r.source_book,
    })),
  });

  const knowledgePoints = extractKnowledgePoints(ctx);
  const problemRequest = buildProblemRequestFromExemplars({
    form,
    knowledgePoints,
    references,
  });
  const pattern = analyzeExemplars(references);

  const generated: GeneratedQuestionDraft[] = [];
  const sessionBodies: string[] = [];
  let failedCount = 0;
  let lastError: string | null = null;

  for (let i = 0; i < form.count; i++) {
    let success = false;
    for (let attempt = 0; attempt <= MAX_RETRIES && !success; attempt++) {
      try {
        let draft = await generateQuestionDraft({ ctx, problemRequest, pattern });
        const refBodies = references.map((r) => r.body);
        if (
          isNearDuplicate(draft.body, refBodies) ||
          isNearDuplicateSession(draft.body, sessionBodies)
        ) {
          failedCount++;
          lastError = "Generated question was too similar to a reference or prior output.";
          continue;
        }

        const { draft: validated, abandoned, validation } = await validateAndRefineDraft({
          draft,
          ctx,
          problemRequest,
          pattern,
        });

        if (abandoned) {
          failedCount++;
          lastError =
            validation.E ??
            "Validation rejected the draft (self-play consistency or expert review failed).";
          continue;
        }

        if (violatesMcqContract(validated, problemRequest)) {
          failedCount++;
          lastError = "Generated output did not match MCQ format (4 options + correct_option required).";
          continue;
        }

        draft = validated;
        sessionBodies.push(draft.body);
        generated.push(draft);
        success = true;
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        failedCount++;
      }
    }
    if (!success) failedCount++;
  }

  const elapsedMs = Date.now() - start;

  try {
    await saveGenerationSession({
      sessionId,
      form,
      referencesUsed: references,
      generated,
      failedCount,
      elapsedMs,
    });
  } catch (saveErr) {
    const saveMessage = saveErr instanceof Error ? saveErr.message : String(saveErr);
    console.error("Failed to save generation session:", saveMessage);
    if (!generated.length) {
      lastError = lastError
        ? `${lastError} (Session also failed to save: ${saveMessage})`
        : `Database save failed: ${saveMessage}. Check DATABASE_URL (use file:./prisma/dev.db).`;
    }
  }

  return {
    sessionId,
    referencesUsed: references,
    generated,
    failedCount,
    elapsedMs,
    lastError: generated.length ? null : lastError ?? (failedCount > 0 ? "All generation attempts failed validation or duplicate checks." : null),
  };
}

export async function generateForVedoraSlot(
  unfilled: VedoraUnfilledSlot
): Promise<GeneratedQuestionDraft | null> {
  const form: TeacherGenerateForm = {
    documentId: unfilled.documentId,
    chapterNumber: unfilled.chapterNumber,
    difficulty: unfilled.slot.difficulty,
    questionType:
      (unfilled.slot.questionType as TeacherGenerateForm["questionType"]) ?? "all",
    count: 1,
  };

  const ctx = await buildGenerationContext({
    documentId: unfilled.documentId,
    chapterNumber: unfilled.chapterNumber,
    slot: unfilled.slot,
    queryHint: unfilled.slot.concept,
  });

  const knowledgePoints = extractKnowledgePoints(ctx);
  const problemRequest = buildProblemRequest({
    slot: unfilled.slot,
    documentId: unfilled.documentId,
    chapterNumber: unfilled.chapterNumber,
  });
  if (!problemRequest.knowledge_points.length) {
    problemRequest.knowledge_points = knowledgePoints;
  }

  const pattern = analyzeExemplars(ctx.referenceQuestions);
  let draft = await generateQuestionDraft({ ctx, problemRequest, pattern });
  const { draft: validated, abandoned } = await validateAndRefineDraft({
    draft,
    ctx,
    problemRequest,
    pattern,
  });

  if (abandoned) return null;
  return validated;
}

export function buildExplainabilityBullets(
  generated: GeneratedQuestionDraft[],
  referencesUsed: { question_number: string; question_id?: string; source_book?: string }[]
): string[] {
  const bullets: string[] = [];
  if (generated.length) {
    bullets.push(
      `${generated.length} question(s) were dynamically generated from KB exemplars (not copied verbatim).`
    );
  }
  const refLabels = referencesUsed
    .slice(0, 3)
    .map((r) => `${r.source_book ?? "Textbook"} Q${r.question_number}`)
    .join(", ");
  if (refLabels) bullets.push(`References: ${refLabels}.`);
  for (const g of generated.slice(0, 2)) {
    if (g.generation_meta.referenceQuestionIds.length) {
      bullets.push(`Mode ${g.generation_meta.mode}: grounded in ingested exercise patterns.`);
    }
  }
  return bullets;
}

export { shouldAutoApprove };
