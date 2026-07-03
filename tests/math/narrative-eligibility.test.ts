import { describe, expect, it } from "vitest";
import { extractStructuralProfile } from "@/lib/math/pedagogy/extract-profile";
import { isNarrativeEligible } from "@/lib/math/narrative/eligibility";
import { resolveNarrativeTopic } from "@/lib/math/narrative/library";

describe("narrative eligibility", () => {
  it("rejects proof-style exemplars", () => {
    const body = "Prove that every invertible matrix is row-equivalent to the identity.";
    const profile = extractStructuralProfile({ body });
    expect(isNarrativeEligible(profile, body).eligible).toBe(false);
  });

  it("rejects Jordan form without applied context", () => {
    const body = "Find the Jordan normal form of the given matrix.";
    const profile = extractStructuralProfile({ body });
    expect(isNarrativeEligible(profile, body).eligible).toBe(false);
  });

  it("allows complex numbers locus problems", () => {
    const body = "Let $z_1 = 2+i$ and $z_2 = 1-i$. Find the locus of $z$ such that $|z-z_1| = 3|z-z_2|$.";
    const profile = extractStructuralProfile({ body, concepts: ["Complex numbers"] });
    expect(isNarrativeEligible(profile, body).eligible).toBe(true);
  });
});

describe("resolveNarrativeTopic", () => {
  it("maps complex number exemplars to complex_numbers", () => {
    const topic = resolveNarrativeTopic({
      body: "Find the modulus and argument of $z = 3 + 4i$.",
      concepts: ["Complex numbers"],
    });
    expect(topic).toBe("complex_numbers");
  });

  it("maps probability exemplars to probability", () => {
    const topic = resolveNarrativeTopic({
      body: "A coin is tossed three times. Find the probability of exactly two heads.",
      concepts: ["Probability"],
    });
    expect(topic).toBe("probability");
  });
});
