import { describe, it, expect } from "vitest";
import type { ProblemRequest } from "@/generation/types";
import {
  applyPhysicsTeacherDirective,
  describeTeacherDirective,
  sanitizeTeacherDirective,
} from "@/lib/physics/directive/compiler";

const baseRequest: ProblemRequest = {
  question_type: "problem_solving",
  knowledge_points: ["inclined plane", "friction"],
  difficulty: "medium",
  bloom_level: "apply",
  generation_mode: "ISOMORPHIC_VARIANT",
  instruction: "Generate a physics problem on incline friction.",
};

describe("physics teacher directive compiler", () => {
  it("returns unchanged request when directive is empty", () => {
    expect(sanitizeTeacherDirective({})).toBeUndefined();
    const out = applyPhysicsTeacherDirective({
      problemRequest: baseRequest,
      directive: undefined,
      formDifficulty: "medium",
    });
    expect(out).toEqual(baseRequest);
  });

  it("applies easier preset with DIFFICULTY_SHIFT", () => {
    const out = applyPhysicsTeacherDirective({
      problemRequest: baseRequest,
      directive: { preset: "easier" },
      formDifficulty: "medium",
    });
    expect(out.difficulty).toBe("easy");
    expect(out.generation_mode).toBe("DIFFICULTY_SHIFT");
    expect(out.instruction).toMatch(/easier/i);
  });

  it("applies narrative + fusion with secondary concepts", () => {
    const out = applyPhysicsTeacherDirective({
      problemRequest: baseRequest,
      directive: {
        preset: "jee_advanced_fusion",
        secondaryConcepts: ["Work-energy theorem", "SHM / oscillations"],
        surfaceStyle: "narrative",
      },
      formDifficulty: "hard",
    });
    expect(out.generation_mode).toBe("NOVEL_COMPOSITION");
    expect(out.knowledge_points).toContain("Work-energy theorem");
    expect(out.instruction).toMatch(/SECONDARY CONCEPTS/);
    expect(out.instruction).toMatch(/passage/i);
  });

  it("appends custom prompt and diagram text-only guidance", () => {
    const out = applyPhysicsTeacherDirective({
      problemRequest: baseRequest,
      directive: {
        customPrompt: "Set on a moving train with a hanging pendulum.",
        diagramPreference: "text_only",
      },
      formDifficulty: "medium",
    });
    expect(out.instruction).toMatch(/moving train/);
    expect(out.instruction).toMatch(/DIAGRAM/);
  });

  it("truncates long custom prompts", () => {
    const long = "x".repeat(600);
    const d = sanitizeTeacherDirective({ customPrompt: long });
    expect(d?.customPrompt?.length).toBe(500);
  });

  it("describes directive for UI preview", () => {
    const text = describeTeacherDirective({
      preset: "harder",
      secondaryConcepts: ["Magnetism"],
      customPrompt: "JEE 2019 style",
    });
    expect(text).toMatch(/harder/);
    expect(text).toMatch(/Magnetism/);
    expect(text).toMatch(/custom note/);
  });
});
