import { describe, expect, it } from "vitest";
import { extractReasoningGraphHeuristic } from "@/lib/physics/rgd/extract-graph";
import { computeRgdScore } from "@/lib/physics/rgd/score";
import { checkRgdGate } from "@/lib/physics/rgd/validate";
import { pickReasoningVariant } from "@/lib/physics/rgd/variants";
import { sanitizeRgdConfig } from "@/lib/physics/rgd/config";

const CENTRAL_REF_STEPS = [
  "Force from potential F = -dU/dr = -kr",
  "Centripetal condition kR = mv^2/R",
  "Solve for speed v",
  "Angular momentum L = mvR",
];

const CENTRAL_GEN_SAME = [
  "F = -dU/dr gives central force",
  "Equate to mv^2/R for circular orbit",
  "Find v",
  "L = mvR",
];

const CENTRAL_GEN_DIFF = [
  "Write effective potential U_eff(r)",
  "Expand about R for small oscillations",
  "Find angular frequency omega",
  "Period T = 2 pi / omega",
];

describe("RGD engine", () => {
  it("scores identical reasoning low diversity", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "Particle in circular orbit with U = kr^2/2. Find L.",
      solution_steps: CENTRAL_REF_STEPS,
      concepts: ["central force", "angular momentum"],
    });
    const gen = extractReasoningGraphHeuristic({
      body: "New orbit. Find L.",
      solution_steps: CENTRAL_GEN_SAME,
      concepts: ["central force", "angular momentum"],
    });
    const score = computeRgdScore(ref, gen);
    expect(score).toBeLessThan(3);
  });

  it("scores different reasoning path higher", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "Circular orbit U = kr^2/2",
      solution_steps: CENTRAL_REF_STEPS,
      concepts: ["central force"],
    });
    const gen = extractReasoningGraphHeuristic({
      body: "Find period of small radial oscillation",
      solution_steps: CENTRAL_GEN_DIFF,
      concepts: ["central force", "oscillation"],
    });
    const score = computeRgdScore(ref, gen);
    expect(score).toBeGreaterThanOrEqual(3);
  });

  it("rejects below min RGD threshold", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "ref",
      solution_steps: CENTRAL_REF_STEPS,
      concepts: ["central force"],
    });
    const gen = extractReasoningGraphHeuristic({
      body: "gen",
      solution_steps: CENTRAL_GEN_SAME,
      concepts: ["central force"],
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

  it("picks central force variant", () => {
    const ref = extractReasoningGraphHeuristic({
      body: "U(r) = kr^2/2 circular orbit",
      solution_steps: CENTRAL_REF_STEPS,
      concepts: ["central force"],
    });
    const v = pickReasoningVariant({ refGraph: ref, body: ref.body, attemptIndex: 0 });
    expect(v.target).not.toBe("angular_momentum");
  });

  it("sanitize returns undefined when disabled", () => {
    expect(sanitizeRgdConfig({ enabled: false })).toBeUndefined();
    expect(sanitizeRgdConfig({ enabled: true })?.minScore).toBe(3);
  });
});
