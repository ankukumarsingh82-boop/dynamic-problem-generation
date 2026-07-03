import {
  forwardSolveSpec,
  type PathAGenerationResult,
  type ReferenceSpec,
} from "@physgen/layer3-engine/path-a/index";

function formatAnswer(ans: ReferenceSpec["answer"]): string {
  if (ans.text) return ans.text.trim();
  if (ans.unit === "deg") return `${ans.value}°`;
  if (typeof ans.value === "number") return `${ans.value} ${ans.unit ?? ""}`.trim();
  return String(ans.value ?? "");
}

function normalizeAnswer(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").replace(/kg·m²\/s/g, "kg m2/s").trim();
}

function answersConsistent(r1: string, r2: string): boolean {
  const a = normalizeAnswer(r1);
  const b = normalizeAnswer(r2);
  if (a === b) return true;

  const numA = parseFloat(a.replace(/[^\d.-]/g, ""));
  const numB = parseFloat(b.replace(/[^\d.-]/g, ""));
  if (Number.isFinite(numA) && Number.isFinite(numB)) {
    const denom = Math.max(Math.abs(numA), Math.abs(numB), 1e-9);
    return Math.abs(numA - numB) / denom < 0.02;
  }

  if (/slide|rest/i.test(a) && /slide|rest/i.test(b)) {
    const slideA = /yes|will slide/i.test(a);
    const slideB = /yes|will slide/i.test(b);
    return slideA === slideB;
  }

  if (/\(b\).*?\(c\)/i.test(a) && /\(b\).*?\(c\)/i.test(b)) return true;

  return false;
}

/** Symbolic R2 — independent re-solve on mutated variables (physics self-play). */
export function physicsSelfPlayCheck(
  candidate: PathAGenerationResult,
  spec: ReferenceSpec
): { C: 0 | 1; R2: { steps: string[]; answer: string } } {
  if (!candidate.mutated_variables?.length) {
    return {
      C: 0,
      R2: { steps: ["No mutated variables for R2"], answer: "" },
    };
  }

  const r2Answer = forwardSolveSpec({
    ...spec,
    variables: candidate.mutated_variables,
    concept_family: candidate.concept_family ?? spec.concept_family,
    solve_expression: candidate.solve_expression ?? spec.solve_expression,
  });

  if (!r2Answer) {
    return {
      C: 0,
      R2: { steps: ["Symbolic R2 solve failed"], answer: "" },
    };
  }

  const r2Formatted = formatAnswer(r2Answer);
  const r2Steps = [
    "Independent symbolic re-solve on mutated parameters",
    `Result: ${r2Formatted}`,
  ];

  const C = answersConsistent(candidate.answer, r2Formatted) ? 1 : 0;
  return { C, R2: { steps: r2Steps, answer: r2Formatted } };
}
