import type { ReferenceSpec, PathAGenerationResult, MutationKind } from "./types";
import {
  buildQuestionFromMutation,
  mutateSpec,
  noveltyScore,
} from "./reference-spec";

export interface PathAGenerateInput {
  spec: ReferenceSpec;
  reference_id: string;
  reference_text: string;
  reference_answer: string;
  sessionBodies?: string[];
  shellOffset?: number;
}

const MUTATIONS: MutationKind[] = ["numeric", "numeric", "context_reword"];

const NOVELTY_THRESHOLDS = [25, 18, 15];

function normalizeText(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function isValidAnswer(answer: string): boolean {
  const a = answer.trim().toLowerCase();
  return a.length > 0 && a !== "null" && a !== "undefined" && !a.includes("null m/s");
}

export function hasSymbolicFamily(spec: ReferenceSpec): boolean {
  return spec.concept_family === "central_force_harmonic" || spec.concept_family === "incline_friction";
}

function hasShellFamily(spec: ReferenceSpec): boolean {
  return hasSymbolicFamily(spec);
}

export function generateFromReferenceSpec(input: PathAGenerateInput): PathAGenerationResult | null {
  const { spec, reference_id, reference_text, reference_answer, sessionBodies = [] } = input;
  const refNorm = normalizeText(reference_text);

  for (const minNovelty of NOVELTY_THRESHOLDS) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const mutation = MUTATIONS[attempt % MUTATIONS.length];
      const mutated = mutateSpec(spec, mutation);
      if (!mutated) continue;

      const built = buildQuestionFromMutation(spec, mutated, (input.shellOffset ?? 0) + attempt);
      if (!isValidAnswer(built.answer)) continue;

      const candNorm = normalizeText(built.question_text);
      if (!hasShellFamily(spec) && candNorm === refNorm) continue;

      const novelty = noveltyScore(reference_text, built.question_text, reference_answer, built.answer);

      if (novelty < minNovelty && !hasShellFamily(spec)) continue;
      if (novelty < 10) continue;

      const tooSimilarSession = sessionBodies.some(
        (b) => noveltyScore(b, built.question_text, "", "") < 15
      );
      if (tooSimilarSession) continue;

      return {
        spec_id: spec.id,
        mutation,
        question_text: built.question_text,
        answer: built.answer,
        solution_steps: built.solution_steps,
        novelty_score: novelty,
        verification_passed: true,
        reference_id,
        mutated_variables: mutated.variables,
        concept_family: spec.concept_family,
        solve_expression: spec.solve_expression,
      };
    }
  }
  return null;
}

export function generateBatchFromSpec(
  input: PathAGenerateInput,
  count: number
): PathAGenerationResult[] {
  const out: PathAGenerationResult[] = [];
  const sessionBodies: string[] = [...(input.sessionBodies ?? [])];

  for (let i = 0; i < count; i++) {
    const result = generateFromReferenceSpec({
      ...input,
      sessionBodies,
      shellOffset: i,
    });
    if (result) {
      out.push(result);
      sessionBodies.push(result.question_text);
    }
  }
  return out;
}
