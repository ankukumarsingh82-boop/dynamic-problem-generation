import { describe, expect, it } from "vitest";
import { extractStructuralProfile } from "@/lib/math/pedagogy/extract-profile";
import { checkPedagogicalComplexity } from "@/lib/math/pedagogy/validate";
import { buildPedagogyPromptBlock } from "@/lib/math/pedagogy/prompt";

describe("pedagogical complexity validation", () => {
  const referenceBody = String.raw`Count the number of $3 \times 3$ integer orthogonal matrices that commute with a given diagonal matrix.`;

  it("extracts matrix order from reference", () => {
    const profile = extractStructuralProfile({ body: referenceBody });
    expect(profile.maxMatrixOrder).toBe(3);
    expect(profile.isCountingProblem).toBe(true);
    expect(profile.topics).toContain("orthogonal");
  });

  it("rejects 3×3 → 4×4 dimension drift", () => {
    const generatedBody = String.raw`Count the number of $4 \times 4$ integer orthogonal matrices that commute with a diagonal matrix.`;
    const result = checkPedagogicalComplexity({
      referenceBody,
      generatedBody,
      config: { enabled: true, maxDrift: 1.0 },
    });
    expect(result.pass).toBe(false);
    expect(result.violations.some((v) => v.includes("4×4"))).toBe(true);
    expect(result.difficulty_drift).toBeGreaterThan(1);
  });

  it("accepts same-order matrix mutation", () => {
    const generatedBody = String.raw`How many $3 \times 3$ integer orthogonal matrices commute with $\mathrm{diag}(2,3,5)$?`;
    const result = checkPedagogicalComplexity({
      referenceBody,
      generatedBody,
      config: { enabled: true, maxDrift: 1.0 },
    });
    expect(result.pass).toBe(true);
    expect(result.generated.maxMatrixOrder).toBe(3);
  });

  it("rejects introducing Jordan form when absent in reference", () => {
    const generatedBody = String.raw`Find the Jordan form of a $3 \times 3$ matrix commuting with a diagonal matrix.`;
    const result = checkPedagogicalComplexity({
      referenceBody,
      generatedBody,
      config: { enabled: true, maxDrift: 1.0 },
    });
    expect(result.pass).toBe(false);
    expect(result.violations.some((v) => /jordan/i.test(v))).toBe(true);
  });

  it("builds pedagogy prompt block with matrix constraints", () => {
    const profile = extractStructuralProfile({ body: referenceBody });
    const block = buildPedagogyPromptBlock(profile);
    expect(block).toContain("3×3");
    expect(block).toContain("Jordan");
  });
});
