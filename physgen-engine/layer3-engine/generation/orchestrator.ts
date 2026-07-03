import type { PPCF, TeacherGenerationIntent } from "../../src/types/ppcf.js";
import { buildPpcfFromTemplate, tryGenerateForTemplate } from "./builders.js";
import {
  getTemplate,
  listGeneratableTemplates,
  pickRandomGeneratableTemplate,
} from "../templates/loader.js";
import { runVerificationPipeline } from "../verification/pipeline.js";

export interface GenerationResult {
  ppcf: PPCF;
  verification: ReturnType<typeof runVerificationPipeline>;
  template_id: string;
  variant: string;
}

/**
 * Generate one verified question. Picks random generatable template unless template_id set.
 */
export function generateFromIntent(intent: TeacherGenerationIntent): GenerationResult | null {
  const template = intent.template_id
    ? getTemplate(intent.template_id)
    : pickRandomGeneratableTemplate(intent.topic);

  if (!template || template.generatable === false) return null;

  const attempt = tryGenerateForTemplate(template, intent);
  if (!attempt) return null;

  const ppcf = buildPpcfFromTemplate(
    template,
    intent,
    attempt.params,
    attempt.values,
    attempt.answerText
  );
  const verification = runVerificationPipeline(ppcf);
  if (!verification.passed) return null;

  return {
    ppcf,
    verification,
    template_id: template.id,
    variant: template.variant ?? "acceleration_down",
  };
}

/** Generate one question per generatable template (demo showcase) */
export function generateAllVariants(intent: TeacherGenerationIntent): GenerationResult[] {
  const templates = listGeneratableTemplates(intent.topic);
  const results: GenerationResult[] = [];

  for (const template of templates) {
    for (let i = 0; i < 15; i++) {
      const attempt = tryGenerateForTemplate(template, intent);
      if (!attempt) continue;
      const ppcf = buildPpcfFromTemplate(
        template,
        intent,
        attempt.params,
        attempt.values,
        attempt.answerText
      );
      const verification = runVerificationPipeline(ppcf);
      if (verification.passed) {
        results.push({
          ppcf,
          verification,
          template_id: template.id,
          variant: template.variant ?? "unknown",
        });
        break;
      }
    }
  }
  return results;
}
