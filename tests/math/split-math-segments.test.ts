import { describe, expect, it } from "vitest";
import { splitMathSegments } from "@/components/MathText";

describe("splitMathSegments", () => {
  it("splits inline math with nested braces", () => {
    const parts = splitMathSegments(
      String.raw`Answer: $S=\boxed{5+\frac{4\sqrt{3}}{3}}$.`
    );
    expect(parts).toEqual([
      "Answer: ",
      String.raw`$S=\boxed{5+\frac{4\sqrt{3}}{3}}$`,
      ".",
    ]);
  });
});
