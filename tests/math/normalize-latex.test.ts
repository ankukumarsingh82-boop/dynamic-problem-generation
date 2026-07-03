import { describe, expect, it } from "vitest";
import { normalizeMathDelimiters, normalizeReferenceMath } from "@/lib/math/normalize-latex";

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

  it("wraps bare \\begin{cases} in display math", () => {
    const input = String.raw`f(x) = \begin{cases} x^2, & x \neq 0,\\ 0, & x = 0. \end{cases}`;
    expect(normalizeMathDelimiters(input)).toBe(
      String.raw`$$f(x) = \begin{cases} x^2, & x \neq 0,\\ 0, & x = 0. \end{cases}$$`
    );
  });
});

describe("normalizeReferenceMath", () => {
  it("wraps inline commands while preserving prose", () => {
    const input = String.raw`Let \mathbb{R} denote the reals and f : \mathbb{R} \to \mathbb{R}.`;
    const out = normalizeReferenceMath(input);
    expect(out).toContain(String.raw`Let $\mathbb{R}$ denote`);
    expect(out).toContain(String.raw`$\mathbb{R}$ $\to$ $\mathbb{R}$`);
  });

  it("renders uploaded-style piecewise definitions", () => {
    const input = String.raw`Let \mathbb{R} denote the set of all real numbers. Define the function f : \mathbb{R} \to \mathbb{R} by
f(x) = \begin{cases}
2 - 2x^2 - x^2 \sin \frac{1}{x} & \text{if } x \neq 0, \\
2 & \text{if } x = 0.
\end{cases}`;
    const out = normalizeReferenceMath(input);
    expect(out).toContain(String.raw`$\mathbb{R}$`);
    expect(out).toContain(String.raw`$$f(x) = \begin{cases}`);
    expect(out).toContain("denote the set of all real numbers");
  });
});
