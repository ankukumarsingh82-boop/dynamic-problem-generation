import { scoreMpgDimensions } from "@/generation/validate/mpg-scorer";
import { routeValidation } from "@/generation/validate/router";
import { selfPlayCheck } from "@/generation/validate/self-play";
import type {
  GeneratedQuestionDraft,
  GenerationContext,
  MpgDimensionScores,
  ProblemRequest,
  QuestionPattern,
} from "@/generation/types";
import { generateMathQuestionDraft } from "@/lib/math/generate/generator";
import { checkPedagogicalComplexity } from "@/lib/math/pedagogy";
import type { PedagogyValidationSummary } from "@/lib/math/pedagogy/types";
import {
  auditNarrativeQuality,
  formatNarrativeFeedback,
  isNarrativeModeActive,
} from "@/lib/math/narrative/validate-narrative";
import {
  auditMathConsistency,
  formatMathConsistencyFeedback,
} from "@/lib/math/validate/math-consistency";
import { mathMultiAgentCheck } from "@/lib/math/validate/multi-agent";
import type { MathConsistencyAudit, NarrativeValidationSummary } from "@/math/types";

export interface MathWanValidationResult {
  C: 0 | 1;
  L: 0 | 1;
  P: 0 | 1;
  E: string | null;
  R2: { steps: string[]; answer: string } | null;
  route: "ACCEPT" | "ABANDON" | "CONSISTENCY_REJECT";
  mpg_scores: MpgDimensionScores | null;
  math_consistency?: MathConsistencyAudit | null;
  pedagogy?: PedagogyValidationSummary | null;
  narrative?: NarrativeValidationSummary | null;
}

async function refineForConsistency(opts: {
  draft: GeneratedQuestionDraft;
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  audit: MathConsistencyAudit;
}): Promise<GeneratedQuestionDraft> {
  return generateMathQuestionDraft({
    ctx: opts.ctx,
    problemRequest: opts.problemRequest,
    pattern: opts.pattern,
    refineContext: {
      R2Summary: "",
      expertFeedback: formatMathConsistencyFeedback(opts.audit),
      consistencyBlock: formatMathConsistencyFeedback(opts.audit),
    },
  });
}

async function refineForNarrative(opts: {
  draft: GeneratedQuestionDraft;
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  audit: NarrativeValidationSummary;
}): Promise<GeneratedQuestionDraft> {
  return generateMathQuestionDraft({
    ctx: opts.ctx,
    problemRequest: opts.problemRequest,
    pattern: opts.pattern,
    refineContext: {
      R2Summary: "",
      expertFeedback: formatNarrativeFeedback(opts.audit),
      narrativeBlock: formatNarrativeFeedback(opts.audit),
    },
  });
}

/** Wan validation for math LLM drafts (consistency → narrative → self-play → experts → refine → MPG). */
export async function validateAndRefineMathDraft(opts: {
  draft: GeneratedQuestionDraft;
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  referenceBody?: string;
  referenceSteps?: string[];
  referenceConcepts?: string[];
  referenceOptions?: { text: string }[];
}): Promise<{
  draft: GeneratedQuestionDraft;
  validation: MathWanValidationResult;
  abandoned: boolean;
}> {
  let draft = opts.draft;
  const narrativeActive = isNarrativeModeActive(opts.problemRequest);

  let consistencyAudit = await auditMathConsistency({
    draft,
    problemRequest: opts.problemRequest,
    referenceBody: opts.referenceBody,
    referenceSteps: opts.referenceSteps,
    referenceConcepts: opts.referenceConcepts,
    referenceOptions: opts.referenceOptions,
  });

  if (!consistencyAudit.pass) {
    draft = await refineForConsistency({
      draft,
      ctx: opts.ctx,
      problemRequest: opts.problemRequest,
      pattern: opts.pattern,
      audit: consistencyAudit,
    });
    consistencyAudit = await auditMathConsistency({
      draft,
      problemRequest: opts.problemRequest,
      referenceBody: opts.referenceBody,
      referenceSteps: opts.referenceSteps,
      referenceConcepts: opts.referenceConcepts,
      referenceOptions: opts.referenceOptions,
    });
  }

  let narrativeAudit: NarrativeValidationSummary | null = null;
  if (narrativeActive && consistencyAudit.pass) {
    narrativeAudit = await auditNarrativeQuality({
      draft,
      referenceBody: opts.referenceBody,
    });
    if (!narrativeAudit.pass) {
      draft = await refineForNarrative({
        draft,
        ctx: opts.ctx,
        problemRequest: opts.problemRequest,
        pattern: opts.pattern,
        audit: narrativeAudit,
      });
      narrativeAudit = await auditNarrativeQuality({
        draft,
        referenceBody: opts.referenceBody,
      });
    }
  }

  const pedagogy = checkPedagogicalComplexity({
    referenceBody: opts.referenceBody ?? "",
    referenceSteps: opts.referenceSteps,
    referenceConcepts: opts.referenceConcepts,
    referenceOptions: opts.referenceOptions,
    generatedBody: draft.body,
    generatedSteps: draft.solution_steps,
    generatedOptions: draft.options,
    generatedConcepts: draft.concepts,
  });

  const pedagogySummary: PedagogyValidationSummary = {
    pass: pedagogy.pass,
    difficulty_drift: pedagogy.difficulty_drift,
    violations: pedagogy.violations,
  };

  if (!consistencyAudit.pass) {
    return {
      draft,
      abandoned: true,
      validation: {
        C: 0,
        L: 0,
        P: pedagogy.pass ? 1 : 0,
        E: formatMathConsistencyFeedback(consistencyAudit),
        R2: null,
        route: "CONSISTENCY_REJECT",
        mpg_scores: null,
        math_consistency: consistencyAudit,
        pedagogy: pedagogySummary,
        narrative: narrativeAudit,
      },
    };
  }

  let { C, R2 } = await selfPlayCheck(draft);
  let { L, E } = await mathMultiAgentCheck(draft, opts.problemRequest);
  let route = routeValidation(C, L);

  if (route === "REFINE") {
    draft = await generateMathQuestionDraft({
      ctx: opts.ctx,
      problemRequest: opts.problemRequest,
      pattern: opts.pattern,
      refineContext: {
        R2Summary: R2 ? [...R2.steps, R2.answer].join("\n") : "",
        expertFeedback: E ?? "Improve consistency and correctness.",
      },
    });

    const postRefineAudit = await auditMathConsistency({
      draft,
      problemRequest: opts.problemRequest,
      referenceBody: opts.referenceBody,
      referenceSteps: opts.referenceSteps,
      referenceConcepts: opts.referenceConcepts,
      referenceOptions: opts.referenceOptions,
    });
    if (!postRefineAudit.pass) {
      return {
        draft,
        abandoned: true,
        validation: {
          C,
          L,
          P: 0,
          E: formatMathConsistencyFeedback(postRefineAudit),
          R2,
          route: "CONSISTENCY_REJECT",
          mpg_scores: null,
          math_consistency: postRefineAudit,
          pedagogy: pedagogySummary,
          narrative: narrativeAudit,
        },
      };
    }

    if (narrativeActive) {
      narrativeAudit = await auditNarrativeQuality({
        draft,
        referenceBody: opts.referenceBody,
      });
    }

    ({ C, R2 } = await selfPlayCheck(draft));
    ({ L, E } = await mathMultiAgentCheck(draft, opts.problemRequest));
    route = routeValidation(C, L);
  }

  if (route === "ABANDON") {
    return {
      draft,
      abandoned: true,
      validation: {
        C,
        L,
        P: pedagogy.pass ? 1 : 0,
        E,
        R2,
        route: "ABANDON",
        mpg_scores: null,
        math_consistency: consistencyAudit,
        pedagogy: pedagogySummary,
        narrative: narrativeAudit,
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
    pedagogy: pedagogySummary,
    narrative: narrativeAudit ?? undefined,
  };

  return {
    draft,
    abandoned: false,
    validation: {
      C,
      L,
      P: pedagogy.pass ? 1 : 0,
      E,
      R2,
      route: "ACCEPT",
      mpg_scores,
      math_consistency: consistencyAudit,
      pedagogy: pedagogySummary,
      narrative: narrativeAudit,
    },
  };
}
