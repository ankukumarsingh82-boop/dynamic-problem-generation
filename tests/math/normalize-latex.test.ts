import { describe, expect, it } from "vitest";
import { normalizeMathDelimiters } from "@/lib/math/normalize-latex";

describe("normalizeMathDelimiters", () => {
  it("converts \\( ... \\) to $ ... $", () => {
    expect(normalizeMathDelimiters(String.raw`Let \(\alpha = 1\).`)).toBe(
      String.raw`Let $\alpha = 1$.`
    );
  });

  it("converts \\[ ... \\] to display math", () => {
    expect(normalizeMathDelimiters(String.raw`\[\frac{1}{2}\]`)).toBe(
      String.raw`$$\frac{1}{2}$$`
    );
  });

  it("wraps bare \\boxed{} with nested braces", () => {
    expect(normalizeMathDelimiters(String.raw`\boxed{\dfrac{3}{4}}`)).toBe(
      String.raw`$\boxed{\dfrac{3}{4}}$`
    );
  });

  it("fixes S=$\\boxed{...} split delimiter from LLM", () => {
    expect(
      normalizeMathDelimiters(String.raw`Therefore, S=$\boxed{5+\frac{4\sqrt{3}}{3}}$.`)
    ).toBe(String.raw`Therefore, $S=\boxed{5+\frac{4\sqrt{3}}{3}}$.`);
  });
});
