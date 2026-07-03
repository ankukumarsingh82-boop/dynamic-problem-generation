import { describe, it, expect } from "vitest";
import type { ProblemRequest } from "@/generation/types";
import {
  applyMathTeacherDirective,
  describeMathTeacherDirective,
  sanitizeMathTeacherDirective,
} from "@/lib/math/directive/compiler";

const baseRequest: ProblemRequest = {
  question_type: "mcq",
  knowledge_points: ["limits", "continuity"],
  difficulty: "medium",
  bloom_level: "apply",
  generation_mode: "ISOMORPHIC_VARIANT",
  instruction: "Generate a calculus MCQ on continuity.",
};

describe("math teacher directive compiler", () => {
  it("returns unchanged request when directive is empty", () => {
    expect(sanitizeMathTeacherDirective({})).toBeUndefined();
    const out = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: undefined,
      formDifficulty: "MEDIUM",
    });
    expect(out).toEqual(baseRequest);
  });

  it("applies easier preset with DIFFICULTY_SHIFT", () => {
    const out = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: { preset: "easier" },
      formDifficulty: "MEDIUM",
    });
    expect(out.difficulty).toBe("easy");
    expect(out.generation_mode).toBe("DIFFICULTY_SHIFT");
    expect(out.instruction).toMatch(/easier/i);
  });

  it("applies fusion with secondary concepts", () => {
    const out = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: {
        preset: "jee_advanced_fusion",
        secondaryConcepts: ["Differentiation", "Definite integrals"],
        surfaceStyle: "narrative",
      },
      formDifficulty: "HARD",
    });
    expect(out.generation_mode).toBe("NOVEL_COMPOSITION");
    expect(out.knowledge_points).toContain("Differentiation");
    expect(out.instruction).toMatch(/SECONDARY CONCEPTS/);
    expect(out.instruction).toMatch(/realistic scenario|NARRATIVE|Embed the mathematics/i);
  });

  it("appends custom prompt and figure text-only guidance", () => {
    const out = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: {
        customPrompt: "Use a piecewise function with sin(1/x) near zero.",
        figurePreference: "text_only",
      },
      formDifficulty: "MEDIUM",
    });
    expect(out.instruction).toMatch(/sin\(1\/x\)/);
    expect(out.instruction).toMatch(/FIGURE/);
  });

  it("truncates long custom prompts", () => {
    const long = "x".repeat(600);
    const d = sanitizeMathTeacherDirective({ customPrompt: long });
    expect(d?.customPrompt?.length).toBe(500);
  });

  it("describes directive for UI preview", () => {
    const text = describeMathTeacherDirective({
      preset: "harder",
      secondaryConcepts: ["Matrices & determinants"],
      customPrompt: "JEE 2020 style",
    });
    expect(text).toMatch(/harder/);
    expect(text).toMatch(/Matrices/);
    expect(text).toMatch(/custom note/);
  });
});
