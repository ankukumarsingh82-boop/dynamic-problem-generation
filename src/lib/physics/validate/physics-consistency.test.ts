import { describe, it, expect } from "vitest";
import type { GeneratedQuestionDraft } from "@/generation/types";
import {
  formatConsistencyFeedback,
  runDeterministicPhysicsChecks,
} from "@/lib/physics/validate/physics-consistency";

function draft(body: string, extra?: Partial<GeneratedQuestionDraft>): GeneratedQuestionDraft {
  return {
    body,
    question_type: "mcq",
    answer: "A",
    solution_steps: ["Step 1"],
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
        question_type: "mcq",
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

describe("physics consistency validator", () => {
  it("rejects smooth bowl + rolling without slipping", () => {
    const body =
      "A uniform solid sphere is released from rest at the top of a smooth hemispherical bowl of radius R. " +
      "It rolls without slipping down the inner surface. Find its speed at the bottom.";
    const violations = runDeterministicPhysicsChecks(draft(body));
    expect(violations.length).toBeGreaterThan(0);
    expect(violations[0]?.code).toBe("SMOOTH_SURFACE_PURE_ROLLING");
  });

  it("rejects frictionless surface + pure rolling in MCQ options", () => {
    const body = "A disc moves on a frictionless horizontal table.";
    const violations = runDeterministicPhysicsChecks(
      draft(body, {
        options: [
          { key: "A", text: "It undergoes pure rolling without slipping" },
          { key: "B", text: "It slides only" },
          { key: "C", text: "It flies off" },
          { key: "D", text: "It stops instantly" },
        ],
      })
    );
    expect(violations.some((v) => v.code === "SMOOTH_SURFACE_PURE_ROLLING")).toBe(true);
  });

  it("passes rough incline with stated friction", () => {
    const body =
      "A block of mass 2 kg rests on a rough incline of angle 30° with coefficient of static friction μs = 0.4. " +
      "Will it slide?";
    const violations = runDeterministicPhysicsChecks(draft(body));
    expect(violations).toHaveLength(0);
  });

  it("formats consistency feedback for refine prompts", () => {
    const feedback = formatConsistencyFeedback({
      pass: false,
      fatal_violations: [
        {
          code: "SMOOTH_SURFACE_PURE_ROLLING",
          claim: "smooth + rolling",
          reason: "Cannot roll without friction.",
          fix_hint: "Add friction or change motion.",
        },
      ],
      warnings: [],
      checklist: {
        internally_consistent: false,
        constraints_realizable: false,
        forces_available: true,
        geometry_valid: true,
        wording_clear: true,
        solvable_without_extra_assumptions: true,
        appropriate_difficulty: true,
        pedagogically_sound: true,
      },
      independent_solve_sketch: "",
    });
    expect(feedback).toContain("PHYSICS CONSISTENCY GATE FAILED");
    expect(feedback).toContain("SMOOTH_SURFACE_PURE_ROLLING");
  });
});
