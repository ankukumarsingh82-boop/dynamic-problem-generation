import { describe, expect, it } from "vitest";
import { sanitizeRgdConfig } from "@/lib/math/rgd/config";
import { extractReasoningGraphHeuristic } from "@/lib/math/rgd/extract-graph";
import { computeRgdScore } from "@/lib/math/rgd/score";
import { checkRgdGate } from "@/lib/math/rgd/validate";
import { pickReasoningVariant } from "@/lib/math/rgd/variants";

const CALC_REF_STEPS = [
  "Find derivative f'(x)",
  "Set f'(x) = 0 for critical points",
  "Apply second derivative test",
  "Conclude maximum value",
];

const CALC_GEN_SAME = [
  "Differentiate f(x)",
  "Solve f'(x)=0",
  "Use second derivative at critical point",
  "Maximum is at x=...",
];

const CALC_GEN_DIFF = [
  "Find f'(x) and build sign chart",
  "Identify intervals where f' changes sign",
  "Locate local maximum from sign change",
  "Evaluate f at that point",
];

describe("Math RGD engine", () => {
  it("scores identical reasoning low diversity", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "Find maximum of f(x) = x^3 - 3x.",
      solution_steps: CALC_REF_STEPS,
      concepts: ["differentiation", "extrema"],
    });
    const gen = extractReasoningGraphHeuristic({
      body: "New function. Find maximum.",
      solution_steps: CALC_GEN_SAME,
      concepts: ["differentiation", "extrema"],
    });
    expect(computeRgdScore(ref, gen)).toBeLessThan(3);
  });

  it("scores different reasoning path higher", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "Find maximum using calculus",
      solution_steps: CALC_REF_STEPS,
      concepts: ["differentiation"],
    });
    const gen = extractReasoningGraphHeuristic({
      body: "Find maximum using sign chart",
      solution_steps: CALC_GEN_DIFF,
      concepts: ["differentiation", "sign chart"],
    });
    expect(computeRgdScore(ref, gen)).toBeGreaterThanOrEqual(3);
  });

  it("rejects below min RGD threshold", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "ref",
      solution_steps: CALC_REF_STEPS,
      concepts: ["differentiation"],
    });
    const gen = extractReasoningGraphHeuristic({
      body: "gen",
      solution_steps: CALC_GEN_SAME,
      concepts: ["differentiation"],
    });
    const gate = checkRgdGate({
      scores: {
        rgd: computeRgdScore(ref, gen),
        cps: 1,
        wms: 0,
        reference_graph: ref,
        generated_graph: gen,
      },
      config: sanitizeRgdConfig({ enabled: true, minScore: 3 })!,
    });
    expect(gate.pass).toBe(false);
    expect(gate.feedback).toMatch(/RGD GATE FAILED/);
  });

  it("picks calculus variant with different target", () => {
    const body = "Find derivative and maximum of polynomial";
    const ref = extractReasoningGraphHeuristic({
      body,
      solution_steps: CALC_REF_STEPS,
      concepts: ["differentiation"],
    });
    const v = pickReasoningVariant({ refGraph: ref, body, attemptIndex: 0 });
    expect(v.path).not.toEqual(ref.node_order);
  });

  it("sanitize returns undefined when disabled", () => {
    expect(sanitizeRgdConfig({ enabled: false })).toBeUndefined();
    expect(sanitizeRgdConfig({ enabled: true })?.minScore).toBe(3);
  });
});
