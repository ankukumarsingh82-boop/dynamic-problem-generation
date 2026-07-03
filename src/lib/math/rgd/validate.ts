import type { GeneratedQuestionDraft } from "@/generation/types";
import type { MathRgdConfig, ReasoningGraph, RgdScores } from "@/lib/math/rgd/types";
import { effectiveMinRgdScore } from "@/lib/math/rgd/config";
import { enrichGraphWorld, extractReasoningGraphHeuristic } from "@/lib/math/rgd/extract-graph";
import { computeCps, computeRgdScore, computeWms, formatRgdFeedback } from "@/lib/math/rgd/score";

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
  config: MathRgdConfig;
}): { pass: boolean; feedback: string | null } {
  const min = effectiveMinRgdScore(opts.config);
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
