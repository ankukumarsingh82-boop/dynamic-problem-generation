import { describe, expect, it } from "vitest";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";
import {
  formatMathConsistencyFeedback,
  runDeterministicMathChecks,
} from "@/lib/math/validate/math-consistency";

function draft(body: string, extra?: Partial<GeneratedQuestionDraft>): GeneratedQuestionDraft {
  return {
    body,
    question_type: "short_answer",
    answer: "42",
    solution_steps: ["Compute"],
    hints: [],
    concepts: [],
    bloom_level: "apply",
    difficulty: "MEDIUM",
    common_error_codes: [],
    validation: {
      self_play_consistent: null,
      multi_agent_pass: null,
      expert_feedback: null,
      shadow_solution_steps: null,
      mpg_scores: null,
    },
    generation_meta: {
      mode: "ISOMORPHIC_VARIANT",
      problem_request: {
        instruction: "test",
        knowledge_points: [],
        question_type: "problem_solving",
        difficulty: "medium",
        bloom_level: "apply",
        generation_mode: "ISOMORPHIC_VARIANT",
      },
      referenceQuestionIds: [],
      theoryBlockIds: [],
      promptVersion: "test",
    },
    ...extra,
  };
}

const problemRequest: ProblemRequest = {
  instruction: "Generate isomorphic variant",
  knowledge_points: ["matrices"],
  question_type: "problem_solving",
  difficulty: "medium",
  bloom_level: "apply",
  generation_mode: "ISOMORPHIC_VARIANT",
};

describe("math consistency validator", () => {
  it("rejects 3×3 → 4×4 matrix dimension increase", () => {
    const refBody = "Let $A$ be a $3 \\times 3$ matrix. Find $\\det(A)$.";
    const genBody = "Let $A$ be a $4 \\times 4$ matrix. Find $\\det(A)$.";
    const violations = runDeterministicMathChecks({
      draft: draft(genBody),
      problemRequest,
      referenceBody: refBody,
    });
    expect(violations.some((v) => v.code === "matrix_dimension_increase")).toBe(true);
  });

  it("rejects MCQ with fewer than 4 options", () => {
    const violations = runDeterministicMathChecks({
      draft: draft("Pick the correct value.", {
        question_type: "mcq",
        options: [
          { key: "A", text: "1" },
          { key: "B", text: "2" },
        ],
        correct_option: "A",
      }),
      problemRequest: { ...problemRequest, question_type: "mcq" },
    });
    expect(violations.some((v) => v.code === "MCQ_CONTRACT")).toBe(true);
  });

  it("formats consistency feedback for refine prompts", () => {
    const feedback = formatMathConsistencyFeedback({
      pass: false,
      fatal_violations: [
        {
          code: "matrix_dimension_increase",
          claim: "Matrix order increased",
          reason: "3×3 → 4×4",
          fix_hint: "Keep same matrix order.",
        },
      ],
      warnings: [],
      checklist: {
        internally_consistent: false,
        domain_restrictions_clear: true,
        isomorphic_to_exemplar: false,
        mcq_format_valid: true,
        solvable_without_extra_assumptions: true,
        appropriate_difficulty: true,
        pedagogically_sound: true,
      },
      independent_solve_sketch: "",
    });
    expect(feedback).toContain("MATH CONSISTENCY GATE FAILED");
    expect(feedback).toContain("matrix_dimension_increase");
  });
});
