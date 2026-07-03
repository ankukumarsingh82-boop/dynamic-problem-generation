import type { GeneratedQuestionDraft } from "@/generation/types";
import type { PhysicsRgdConfig, RgdScores } from "@/lib/physics/rgd/types";
import { enrichGraphWorld, extractReasoningGraphHeuristic } from "@/lib/physics/rgd/extract-graph";
import {
  computeCps,
  computeRgdScore,
  computeWms,
  formatRgdFeedback,
} from "@/lib/physics/rgd/score";
import { effectiveMinRgdScore } from "@/lib/physics/rgd/config";
import type { ReasoningGraph } from "@/lib/physics/rgd/types";

export function scoreGeneratedRgd(opts: {
  referenceBody: string;
  referenceSteps: string[];
  referenceConcepts: string[];
  draft: GeneratedQuestionDraft;
  refGraph?: ReasoningGraph;
}): RgdScores {
  const refGraph =
    opts.refGraph ??
    enrichGraphWorld(
      extractReasoningGraphHeuristic({
        body: opts.referenceBody,
        solution_steps: opts.referenceSteps,
        concepts: opts.referenceConcepts,
      }),
      opts.referenceBody
    );

  const genGraph = enrichGraphWorld(
    extractReasoningGraphHeuristic({
      body: opts.draft.body,
      solution_steps: opts.draft.solution_steps,
      concepts: opts.draft.concepts ?? refGraph.concepts,
    }),
    opts.draft.body
  );

  return {
    rgd: computeRgdScore(refGraph, genGraph),
    cps: computeCps(refGraph, genGraph),
    wms: computeWms(refGraph, genGraph),
    reference_graph: refGraph,
    generated_graph: genGraph,
    assigned_target: opts.draft.generation_meta.problem_request.rgd?.assigned_target,
    assigned_path: opts.draft.generation_meta.problem_request.rgd?.assigned_path,
  };
}

export function checkRgdGate(opts: {
  scores: RgdScores;
  config: PhysicsRgdConfig;
  examMimicPreset?: boolean;
}): { pass: boolean; feedback: string | null } {
  const min = effectiveMinRgdScore(opts.config, opts.examMimicPreset);
  if (opts.scores.rgd >= min) {
    return { pass: true, feedback: null };
  }
  return {
    pass: false,
    feedback: formatRgdFeedback(
      opts.scores.reference_graph,
      opts.scores.generated_graph,
      opts.scores.rgd,
      min
    ),
  };
}
