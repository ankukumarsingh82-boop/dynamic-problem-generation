import type { StructuralProfile } from "@/lib/math/pedagogy/types";

/** Safe mutation guidance injected into generation prompts. */
export function buildPedagogyPromptBlock(profile: StructuralProfile): string {
  const lines = [
    "PEDAGOGICAL COMPLEXITY (mandatory):",
    "Preserve the educational level of the reference — not just mathematical validity.",
    "Keep the same reasoning depth, syllabus scope, and expected solving time.",
  ];

  if (profile.maxMatrixOrder != null) {
    lines.push(
      `- Preserve matrix order ${profile.maxMatrixOrder}×${profile.maxMatrixOrder}; do NOT increase dimension (e.g. ${profile.maxMatrixOrder}×${profile.maxMatrixOrder} → ${profile.maxMatrixOrder + 1}×${profile.maxMatrixOrder + 1} is forbidden).`
    );
    lines.push(
      "- Safe matrix mutations: change entries, diagonal values, repeated eigenvalues, counting objective, or compare two matrices of the SAME order."
    );
  }

  if (profile.polynomialDegree != null) {
    lines.push(`- Preserve polynomial degree ≤ ${profile.polynomialDegree}.`);
  }

  if (profile.isCountingProblem) {
    lines.push("- Keep a finite counting objective (how many / number of).");
  }

  if (profile.topics.includes("orthogonal") || profile.topics.includes("matrices")) {
    lines.push(
      "- Do NOT introduce Jordan form, characteristic polynomials, or eigenvectors unless the reference already uses them."
    );
  }

  lines.push(
    "- Prefer: new numerical values, notation, wording, or equivalent properties at the SAME complexity.",
    "- Reject-worthy drift: larger matrices, higher-degree polynomials, more variables, longer proofs, or advanced theory not in the reference."
  );

  return lines.join("\n");
}

export function buildPedagogyRefineFeedback(violations: string[]): string {
  return [
    "PEDAGOGICAL COMPLEXITY REJECT:",
    ...violations.map((v) => `- ${v}`),
    "Regenerate at the SAME structural complexity as the reference exemplar.",
  ].join("\n");
}
