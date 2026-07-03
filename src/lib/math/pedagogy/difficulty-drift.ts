import type {
  DifficultyDriftBreakdown,
  StructuralProfile,
} from "@/lib/math/pedagogy/types";
import { checkTopicMutationRules } from "@/lib/math/pedagogy/topic-rules";

function solutionStepDrift(reference: StructuralProfile, generated: StructuralProfile): number {
  const refSteps = Math.max(reference.solutionStepCount, 1);
  const genSteps = generated.solutionStepCount;
  if (genSteps <= refSteps) return 0;
  const ratio = genSteps / refSteps;
  if (ratio >= 2) return 1.0;
  if (ratio >= 1.5) return 0.5;
  return 0.25;
}

function problemClassDrift(reference: StructuralProfile, generated: StructuralProfile): number {
  let drift = 0;
  if (!reference.isProofProblem && generated.isProofProblem) drift += 0.75;
  return drift;
}

export function computeDifficultyDrift(
  reference: StructuralProfile,
  generated: StructuralProfile
): { breakdown: DifficultyDriftBreakdown; violations: string[] } {
  const topicViolations = checkTopicMutationRules(reference, generated);

  const breakdown: DifficultyDriftBreakdown = {
    matrixOrder: 0,
    polynomialDegree: 0,
    variableCount: 0,
    solutionSteps: solutionStepDrift(reference, generated),
    forbiddenConcepts: 0,
    problemClass: problemClassDrift(reference, generated),
    total: 0,
  };

  const violations: string[] = [];

  for (const v of topicViolations) {
    violations.push(v.message);
    if (v.code === "matrix_dimension_increase") breakdown.matrixOrder += v.drift;
    else if (v.code === "polynomial_degree_increase") breakdown.polynomialDegree += v.drift;
    else if (v.code === "variable_count_increase") breakdown.variableCount += v.drift;
    else if (v.code.startsWith("introduced_")) breakdown.forbiddenConcepts += v.drift;
    else breakdown.problemClass += v.drift;
  }

  breakdown.total =
    breakdown.matrixOrder +
    breakdown.polynomialDegree +
    breakdown.variableCount +
    breakdown.solutionSteps +
    breakdown.forbiddenConcepts +
    breakdown.problemClass;

  return { breakdown, violations };
}
