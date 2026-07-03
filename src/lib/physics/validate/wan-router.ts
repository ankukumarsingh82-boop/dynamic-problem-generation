import { generatePhysicsQuestionDraft } from "@/lib/physics/generate/generator";
import { physicsMultiAgentCheck } from "@/lib/physics/validate/multi-agent";
import {
  auditPhysicsConsistency,
  formatConsistencyFeedback,
} from "@/lib/physics/validate/physics-consistency";
import { scoreMpgDimensions } from "@/generation/validate/mpg-scorer";
import { selfPlayCheck } from "@/generation/validate/self-play";
import type {
  GeneratedQuestionDraft,
  GenerationContext,
  MpgDimensionScores,
  ProblemRequest,
  QuestionPattern,
} from "@/generation/types";
import type { PhysicsConsistencyAudit } from "@/physics/types";
import { routeValidation } from "@/generation/validate/router";

export interface PhysicsWanValidationResult {
  C: 0 | 1;
  L: 0 | 1;
  P: 0 | 1;
  E: string | null;
  R2: { steps: string[]; answer: string } | null;
  route: "ACCEPT" | "ABANDON" | "CONSISTENCY_REJECT";
  mpg_scores: MpgDimensionScores | null;
  physics_consistency?: PhysicsConsistencyAudit | null;
}

async function refineForConsistency(opts: {
  draft: GeneratedQuestionDraft;
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  examTier: string;
  audit: PhysicsConsistencyAudit;
}): Promise<GeneratedQuestionDraft> {
  const feedback = formatConsistencyFeedback(opts.audit);
  return generatePhysicsQuestionDraft({
    ctx: opts.ctx,
    problemRequest: opts.problemRequest,
    pattern: opts.pattern,
    examTier: opts.examTier,
    refineContext: {
      R2Summary: "",
      expertFeedback: feedback,
      consistencyBlock: feedback,
    },
  });
}

/** Wan validation for physics LLM drafts (consistency → self-play → experts → refine → MPG). */
export async function validateAndRefinePhysicsDraft(opts: {
  draft: GeneratedQuestionDraft;
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  examTier: string;
}): Promise<{
  draft: GeneratedQuestionDraft;
  validation: PhysicsWanValidationResult;
  abandoned: boolean;
}> {
  let draft = opts.draft;

  let consistencyAudit = await auditPhysicsConsistency({
    draft,
    problemRequest: opts.problemRequest,
    examTier: opts.examTier,
  });

  if (!consistencyAudit.pass) {
    draft = await refineForConsistency({
      draft,
      ctx: opts.ctx,
      problemRequest: opts.problemRequest,
      pattern: opts.pattern,
      examTier: opts.examTier,
      audit: consistencyAudit,
    });
    consistencyAudit = await auditPhysicsConsistency({
      draft,
      problemRequest: opts.problemRequest,
      examTier: opts.examTier,
    });
  }

  if (!consistencyAudit.pass) {
    return {
      draft,
      abandoned: true,
      validation: {
        C: 0,
        L: 0,
        P: 0,
        E: formatConsistencyFeedback(consistencyAudit),
        R2: null,
        route: "CONSISTENCY_REJECT",
        mpg_scores: null,
        physics_consistency: consistencyAudit,
      },
    };
  }

  let { C, R2 } = await selfPlayCheck(draft);
  let { L, E } = await physicsMultiAgentCheck(draft, opts.problemRequest);
  let route = routeValidation(C, L);

  if (route === "REFINE") {
    const refined = await generatePhysicsQuestionDraft({
      ctx: opts.ctx,
      problemRequest: opts.problemRequest,
      pattern: opts.pattern,
      examTier: opts.examTier,
      refineContext: {
        R2Summary: R2 ? [...R2.steps, R2.answer].join("\n") : "",
        expertFeedback: E ?? "Improve consistency and correctness.",
      },
    });
    draft = refined;

    const postRefineAudit = await auditPhysicsConsistency({
      draft,
      problemRequest: opts.problemRequest,
      examTier: opts.examTier,
    });
    if (!postRefineAudit.pass) {
      return {
        draft,
        abandoned: true,
        validation: {
          C,
          L,
          P: 0,
          E: formatConsistencyFeedback(postRefineAudit),
          R2,
          route: "CONSISTENCY_REJECT",
          mpg_scores: null,
          physics_consistency: postRefineAudit,
        },
      };
    }

    ({ C, R2 } = await selfPlayCheck(draft));
    ({ L, E } = await physicsMultiAgentCheck(draft, opts.problemRequest));
    route = routeValidation(C, L);
  }

  if (route === "ABANDON") {
    return {
      draft,
      abandoned: true,
      validation: {
        C,
        L,
        P: 1,
        E,
        R2,
        route: "ABANDON",
        mpg_scores: null,
        physics_consistency: consistencyAudit,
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
    validation: {
      C,
      L,
      P: 1,
      E,
      R2,
      route: "ACCEPT",
      mpg_scores,
      physics_consistency: consistencyAudit,
    },
  };
}
