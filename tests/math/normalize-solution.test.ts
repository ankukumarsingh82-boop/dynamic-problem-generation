import { describe, expect, it } from "vitest";
import {
  normalizeMathContent,
  normalizeSolutionText,
  prepareSolutionAnswer,
  prepareSolutionSteps,
  stripSolutionStepPrefix,
} from "@/lib/math/normalize-solution";

describe("normalize-solution", () => {
  it("strips duplicate step numbering", () => {
    expect(stripSolutionStepPrefix("1. State Snell's law.")).toBe("State Snell's law.");
    expect(stripSolutionStepPrefix("Step 2: Substitute values.")).toBe("Substitute values.");
  });

  it("wraps bare boxed answer for KaTeX", () => {
    expect(prepareSolutionAnswer(String.raw`\boxed{\text{Solid P}}`)).toBe(
      String.raw`$\boxed{\text{Solid P}}$`
    );
  });

  it("strips Answer: prefix", () => {
    expect(prepareSolutionAnswer("Answer: 42 m/s")).toBe("42 m/s");
  });

  it("prepares steps without double numbers", () => {
    const steps = prepareSolutionSteps([
      "1. Use $n\\sin i = n'\\sin r$.",
      "2. Compare refractive indices.",
    ]);
    expect(steps[0]).not.toMatch(/^1\./);
    expect(steps[0]).toContain("Use");
    expect(steps[0]).toContain("$n\\sin i = n'\\sin r$");
  });

  it("wraps bare subscripts in math delimiters", () => {
    const out = normalizeSolutionText("Refractive index n_{air} is about 1.");
    expect(out).toContain("$n_{air}$");
  });

  it("wraps full bare LaTeX calorimetry step", () => {
    const step = String.raw`m_{\text{Al}}c_{\text{Al}} \Delta T = (0.40\,\text{kg})(9.0\times 10^{2})(150)\,\text{K}`;
    const out = normalizeSolutionText(step);
    expect(out.startsWith("$")).toBe(true);
    expect(out.endsWith("$")).toBe(true);
    expect(out).toContain("\\text{Al}");
  });

  it("strips nested dollars inside dfrac", () => {
    const step = String.raw`L_{\!X} = \dfrac{$Q_{\text{Al}}$}{$m_{X}$}`;
    const out = normalizeSolutionText(step);
    expect(out).not.toMatch(/\{\s*\$/);
    expect(out).toContain("\\dfrac");
  });

  it("splits prose and glued LaTeX (motor emf step)", () => {
    const step = String.raw`Theinducedemfis\varepsilon = -\dfrac{d\Phi}{dt}=B A \omega \sin\theta`;
    const out = normalizeSolutionText(step);
    expect(out.toLowerCase()).toContain("induced");
    expect(out.toLowerCase()).toContain("emf");
    expect(out).toContain("\\varepsilon");
    expect(out).toMatch(/\$.*\\varepsilon/);
  });

  it("splits prose before tau (torque step)", () => {
    const step = String.raw`Magnetictorqueonacurrentloopis\tau = I A B \sin\theta = \dfrac{B^{2}A^{2}\omega}{R}\sin^{2}\theta`;
    const out = normalizeSolutionText(step);
    expect(out.toLowerCase()).toContain("magnetic torque");
    expect(out).toContain("\\tau");
  });

  it("wraps numeric answer with times and text", () => {
    const out = prepareSolutionAnswer(String.raw`7.4 \times 10^{-2} \text{N}\cdot\text{m}`);
    expect(out.startsWith("$")).toBe(true);
    expect(out).toContain("\\times");
  });

  it("wraps piecewise function definitions for generated questions", () => {
    const body = String.raw`Let g: \mathbb{R} \to \mathbb{R} be defined by
g(x)=\begin{cases} x^{3}+x^{3}\cos(\dfrac{1}{x}), & x \neq 0,\\[4pt] 0, & x=0. \end{cases}
WhichoneofthefollowingstatementsisTRUE?`;
    const out = normalizeMathContent(body);
    expect(out).toContain(String.raw`\begin{cases}`);
    expect(out).toMatch(/\$\$.*\\begin\{cases\}/);
    expect(out).toContain("Which one of the following statements is TRUE?");
  });

  it("unescapes literal \\n before prose and splits glued words", () => {
    const step = String.raw`\nFor x \neq 0, sogiscontinuousat0. \nSince the limit is 0, Option D is false.`;
    const out = normalizeSolutionText(step);
    expect(out).not.toContain(String.raw`\nFor`);
    expect(out.toLowerCase()).toContain("for x");
    expect(out.toLowerCase()).toContain("continuous");
    expect(out.toLowerCase()).toContain("since");
    expect(out).toContain("\\neq");
  });

  it("prepareSolutionSteps only strips numbering for display pipeline", () => {
    const steps = prepareSolutionSteps(["1. Check continuity at 0."]);
    expect(steps[0]).toBe("Check continuity at 0.");
    expect(steps[0]).not.toContain("$");
  });

  it("handles Since ... we get with mixed dollars", () => {
    const step = String.raw`Since $\langle\sin^{2}\theta\rangle = \frac{1}{2}$, we get \tau_{\text{avg}}=\Big\langle \dfrac{B^{2}A^{2}\omega}{R}\sin^{2}\theta \Big\rangle`;
    const out = normalizeSolutionText(step);
    expect(out).toContain("Since");
    expect(out).toContain("$\\tau");
    expect(out).toContain("\\langle");
  });
});
