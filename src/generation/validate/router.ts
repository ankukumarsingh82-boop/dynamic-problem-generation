import { generateQuestionDraft } from "@/generation/generate/generator";
import { multiAgentCheck } from "@/generation/validate/multi-agent";
import { scoreMpgDimensions } from "@/generation/validate/mpg-scorer";
import { selfPlayCheck } from "@/generation/validate/self-play";
import type {
  GeneratedQuestionDraft,
  GenerationContext,
  ProblemRequest,
  QuestionPattern,
  ValidationResult,
} from "@/generation/types";

export function routeValidation(C: 0 | 1, L: 0 | 1): ValidationResult["route"] {
  if (C === 1 && L === 1) return "ACCEPT";
  if (C === 0 && L === 0) return "REFINE";
  // Mixed signals — refine once instead of abandoning immediately
  return "REFINE";
}

export async function validateAndRefineDraft(opts: {
  draft: GeneratedQuestionDraft;
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
}): Promise<{ draft: GeneratedQuestionDraft; validation: ValidationResult; abandoned: boolean }> {
  let draft = opts.draft;
  let { C, R2 } = await selfPlayCheck(draft);
  let { L, E } = await multiAgentCheck(draft, opts.problemRequest);
  let route = routeValidation(C, L);

  if (route === "REFINE") {
    const refined = await generateQuestionDraft({
      ctx: opts.ctx,
      problemRequest: opts.problemRequest,
      pattern: opts.pattern,
      refineContext: {
        R2Summary: R2 ? [...R2.steps, R2.answer].join("\n") : "",
        expertFeedback: E ?? "Improve consistency and correctness.",
      },
    });
    draft = refined;
    ({ C, R2 } = await selfPlayCheck(draft));
    ({ L, E } = await multiAgentCheck(draft, opts.problemRequest));
    route = routeValidation(C, L);
  }

  if (route === "ABANDON") {
    return {
      draft,
      abandoned: true,
      validation: {
        C,
        L,
        E,
        R2,
        route,
        mpg_scores: null,
      },
    };
  }

  const mpg_scores = await scoreMpgDimensions(draft, opts.problemRequest);

  draft.validation = {
    self_play_consistent: C === 1,
    multi_agent_pass: L === 1,
    expert_feedback: E,
    shadow_solution_steps: R2?.steps ?? null,
    mpg_scores,
  };

  return {
    draft,
    abandoned: false,
    validation: { C, L, E, R2, route: "ACCEPT", mpg_scores },
  };
}
