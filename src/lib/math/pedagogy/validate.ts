import { extractStructuralProfile, summarizeProfile } from "@/lib/math/pedagogy/extract-profile";
import { computeDifficultyDrift } from "@/lib/math/pedagogy/difficulty-drift";
import { buildPedagogyRefineFeedback } from "@/lib/math/pedagogy/prompt";
import type {
  PedagogyGateConfig,
  PedagogyValidationResult,
} from "@/lib/math/pedagogy/types";

const DEFAULT_MAX_DRIFT = parseFloat(process.env.MATH_PEDAGOGY_MAX_DRIFT ?? "1.0");

export function sanitizePedagogyConfig(
  partial?: Partial<PedagogyGateConfig>
): PedagogyGateConfig {
  const enabled =
    partial?.enabled ??
    process.env.MATH_PEDAGOGY_ENABLED !== "false";
  const maxDrift =
    partial?.maxDrift ??
    (Number.isFinite(DEFAULT_MAX_DRIFT) ? DEFAULT_MAX_DRIFT : 1.0);
  return { enabled, maxDrift: Math.max(0.25, maxDrift) };
}

export function checkPedagogicalComplexity(opts: {
  referenceBody: string;
  referenceSteps?: string[];
  referenceConcepts?: string[];
  referenceOptions?: { text: string }[];
  generatedBody: string;
  generatedSteps?: string[];
  generatedOptions?: { text: string }[];
  generatedConcepts?: string[];
  config?: PedagogyGateConfig;
}): PedagogyValidationResult {
  const config = opts.config ?? sanitizePedagogyConfig();

  const reference = extractStructuralProfile({
    body: opts.referenceBody,
    solutionSteps: opts.referenceSteps,
    options: opts.referenceOptions,
    concepts: opts.referenceConcepts,
  });

  const generated = extractStructuralProfile({
    body: opts.generatedBody,
    solutionSteps: opts.generatedSteps,
    options: opts.generatedOptions,
    concepts: opts.generatedConcepts,
  });

  const { breakdown, violations } = computeDifficultyDrift(reference, generated);
  const pass = !config.enabled || breakdown.total <= config.maxDrift;

  return {
    pass,
    difficulty_drift: breakdown.total,
    breakdown,
    violations,
    reference: summarizeProfile(reference),
    generated: summarizeProfile(generated),
    feedback: pass ? "" : buildPedagogyRefineFeedback(violations),
  };
}
