import { describe, expect, it } from "vitest";
import type { ProblemRequest } from "@/generation/types";
import {
  applyMathTeacherDirective,
  enrichProblemRequestWithNarrative,
} from "@/lib/math/directive/compiler";

const baseRequest: ProblemRequest = {
  question_type: "problem_solving",
  knowledge_points: ["Complex numbers"],
  difficulty: "hard",
  bloom_level: "apply",
  generation_mode: "ISOMORPHIC_VARIANT",
  instruction: "Generate an isomorphic complex numbers problem.",
};

describe("narrative directive compiler", () => {
  it("includes core narrative rules in preset block", () => {
    const out = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: { preset: "narrative" },
      formDifficulty: "HARD",
    });
    expect(out.instruction).toMatch(/NARRATIVE MODE/);
    expect(out.instruction).toMatch(/presentation transformation only/i);
  });

  it("injects topic library for complex number references", () => {
    const base = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: { preset: "narrative" },
      formDifficulty: "HARD",
    });
    const out = enrichProblemRequestWithNarrative({
      problemRequest: base,
      directive: { preset: "narrative" },
      referenceBody:
        "Let $z_1 = 2+i$ and $z_2 = 1-i$. Find the locus of $z$ with $|z-z_1| = 3|z-z_2|$.",
      referenceConcepts: ["Complex numbers"],
    });
    expect(out.instruction).toMatch(/NARRATIVE TOPIC \(Complex numbers\)/);
    expect(out.instruction).toMatch(/communication towers|GPS|drone/i);
  });

  it("skips narrative for proof exemplars", () => {
    const base = applyMathTeacherDirective({
      problemRequest: baseRequest,
      directive: { preset: "narrative" },
      formDifficulty: "HARD",
    });
    const out = enrichProblemRequestWithNarrative({
      problemRequest: base,
      directive: { preset: "narrative" },
      referenceBody: "Prove that $\\det(AB) = \\det(A)\\det(B)$ for all square matrices $A,B$.",
      referenceConcepts: ["Matrices"],
    });
    expect(out.instruction).toMatch(/NARRATIVE SKIPPED/);
  });
});
