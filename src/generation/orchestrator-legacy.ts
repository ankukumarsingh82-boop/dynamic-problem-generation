import { analyzeExemplars } from "@/generation/analyze/exemplar-analyzer";
import { generateQuestionDraft } from "@/generation/generate/generator";
import { buildProblemRequest } from "@/generation/request/problem-request-builder";
import {
  buildGenerationContext,
  extractKnowledgePoints,
} from "@/generation/retrieval/context-builder";
import type {
  GeneratedQuestionDraft,
  TeacherGenerateForm,
  VedoraUnfilledSlot,
} from "@/generation/types";
import { validateAndRefineDraft } from "@/generation/validate/router";
import { shouldAutoApprove } from "@/generation/validate/mpg-scorer";

/** Vedora slot generation — keeps full KB retrieval path. */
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
  const draft = await generateQuestionDraft({ ctx, problemRequest, pattern });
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
    if (g.validation.rgd) {
      bullets.push(`RGD ${g.validation.rgd.rgd}/5 — different reasoning path from reference.`);
    }
  }
  return bullets;
}

export { shouldAutoApprove };
