import type { StructuralProfile } from "@/lib/math/pedagogy/types";

const FORBIDDEN_WITHOUT_REFERENCE = [
  "jordan",
  "characteristic_polynomial",
  "eigenvector",
] as const;

export interface TopicRuleViolation {
  code: string;
  message: string;
  drift: number;
}

/** Topic-specific unsafe mutations (matrices, polynomials, counting, etc.). */
export function checkTopicMutationRules(
  reference: StructuralProfile,
  generated: StructuralProfile
): TopicRuleViolation[] {
  const violations: TopicRuleViolation[] = [];

  if (
    reference.maxMatrixOrder != null &&
    generated.maxMatrixOrder != null &&
    generated.maxMatrixOrder > reference.maxMatrixOrder
  ) {
    violations.push({
      code: "matrix_dimension_increase",
      message: `Matrix order increased (${reference.maxMatrixOrder}×${reference.maxMatrixOrder} → ${generated.maxMatrixOrder}×${generated.maxMatrixOrder}).`,
      drift: 2 + (generated.maxMatrixOrder - reference.maxMatrixOrder) * 0.5,
    });
  }

  if (
    reference.polynomialDegree != null &&
    generated.polynomialDegree != null &&
    generated.polynomialDegree > reference.polynomialDegree
  ) {
    violations.push({
      code: "polynomial_degree_increase",
      message: `Polynomial degree increased (degree ${reference.polynomialDegree} → ${generated.polynomialDegree}).`,
      drift: 0.75 * (generated.polynomialDegree - reference.polynomialDegree),
    });
  }

  if (
    reference.variableCount != null &&
    generated.variableCount != null &&
    generated.variableCount > reference.variableCount
  ) {
    violations.push({
      code: "variable_count_increase",
      message: `More variables introduced (${reference.variableCount} → ${generated.variableCount}).`,
      drift: 0.4 * (generated.variableCount - reference.variableCount),
    });
  }

  if (reference.isCountingProblem && !generated.isCountingProblem) {
    violations.push({
      code: "counting_to_non_counting",
      message: "Reference is a counting problem but the generated question is not.",
      drift: 0.5,
    });
  }

  if (!reference.isCountingProblem && generated.isCountingProblem && reference.maxMatrixOrder) {
    violations.push({
      code: "non_counting_to_counting",
      message: "Generated question adds counting structure not present in the reference.",
      drift: 0.35,
    });
  }

  if (reference.hasFiniteDomain && !generated.hasFiniteDomain) {
    violations.push({
      code: "finite_to_infinite",
      message: "Generated question moves from a finite setting to an infinite one.",
      drift: 1.0,
    });
  }

  for (const topic of FORBIDDEN_WITHOUT_REFERENCE) {
    if (!reference.topics.includes(topic) && generated.topics.includes(topic)) {
      const labels: Record<string, string> = {
        jordan: "Jordan form",
        characteristic_polynomial: "characteristic polynomial",
        eigenvector: "eigenvectors",
      };
      violations.push({
        code: `introduced_${topic}`,
        message: `Introduced ${labels[topic] ?? topic}, which was not required by the reference.`,
        drift: topic === "jordan" ? 2.0 : 1.25,
      });
    }
  }

  if (reference.topics.includes("matrices") || reference.topics.includes("orthogonal")) {
    if (generated.topics.includes("eigenvalue") && !reference.topics.includes("eigenvalue")) {
      violations.push({
        code: "introduced_eigenvalue",
        message: "Introduced eigenvalues though the reference used orthogonal/diagonal structure only.",
        drift: 1.0,
      });
    }
  }

  return violations;
}
