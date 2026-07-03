import { describe, expect, it } from "vitest";
import {
  formatNarrativeFeedback,
  runDeterministicNarrativeChecks,
} from "@/lib/math/narrative/validate-narrative";

describe("narrative deterministic validation", () => {
  it("rejects Alice and Bob decorative stories", () => {
    const body =
      "Alice and Bob are studying complex numbers. Let $z_1 = 2+i$ and $z_2 = 1-i$. Find $|z_1 - z_2|$.";
    const violations = runDeterministicNarrativeChecks(body);
    expect(violations.some((v) => /Alice|Bob|decorative/i.test(v))).toBe(true);
  });

  it("rejects bare Let z without scenario", () => {
    const body = "Let $z_1 = 2+i$ and $z_2 = 1-i$. Find the area enclosed by the locus $|z-z_1| = 3|z-z_2|$.";
    const violations = runDeterministicNarrativeChecks(body);
    expect(violations.some((v) => /bare 'Let/i.test(v))).toBe(true);
  });

  it("accepts embedded tower narrative", () => {
    const body =
      "Two communication towers are located at complex points $z_1 = 2+i$ and $z_2 = 1-i$. " +
      "A drone adjusts its position so that its distance from the first tower is three times its distance from the second. " +
      "Determine the area enclosed by the possible positions of the drone.";
    expect(runDeterministicNarrativeChecks(body)).toHaveLength(0);
  });

  it("formats narrative feedback for refine prompts", () => {
    const text = formatNarrativeFeedback({
      nqs: 2,
      pass: false,
      violations: ["Decorative story"],
    });
    expect(text).toContain("NARRATIVE QUALITY GATE FAILED");
    expect(text).toContain("NQS 2/5");
  });
});
