import { describe, expect, it } from "vitest";
import { truncateMathText } from "@/lib/math/truncate-math";

describe("truncateMathText", () => {
  it("does not split inline math delimiters", () => {
    const body =
      "Evaluate the sum " +
      String.raw`$\left(\dfrac{\cosec 1^\circ}{\sin^2 2^\circ}+\dfrac{\cosec 2^\circ}{\sin^2 3^\circ}+\cdots\right)$` +
      " using telescoping.";
    const out = truncateMathText(body, 80);
    expect(out).not.toMatch(/\$\S*…/);
    expect(out.endsWith("…")).toBe(true);
  });

  it("returns short text unchanged", () => {
    expect(truncateMathText(String.raw`Let $\alpha=1$.`, 200)).toBe(
      String.raw`Let $\alpha=1$.`
    );
  });
});
