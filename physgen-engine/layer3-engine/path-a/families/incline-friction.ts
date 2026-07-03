import type { ReferenceSpec, ReferenceVariable, MutatedInstance } from "../types";

function round(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

export type InclineSolveMode =
  | "incline_acceleration_down"
  | "incline_static_slide"
  | "incline_min_angle";

export function detectInclineSolveMode(body: string): InclineSolveMode {
  if (/minimum angle|min(?:imum)?\s*angle|angle.*start sliding/i.test(body)) {
    return "incline_min_angle";
  }
  if (/will it slide|remains at rest|at rest on/i.test(body)) {
    return "incline_static_slide";
  }
  return "incline_acceleration_down";
}

export function isInclineFrictionText(body: string): boolean {
  if (/potential energy|circular orbit|U\s*\(\s*r\s*\)/i.test(body)) return false;
  return /incline|inclined|ramp|rough plane|coefficient of friction|μ[_s]?|mu[_s]?\s*=/i.test(
    body
  );
}

export function solveIncline(
  mode: InclineSolveMode,
  variables: ReferenceVariable[]
): ReferenceSpec["answer"] | null {
  const get = (sym: string) => variables.find((v) => v.symbol === sym)?.value;
  const theta = get("theta");
  const mu = get("mu") ?? get("mu_s");
  const g = get("g") ?? 9.8;
  const m = get("m") ?? 1;
  const F = get("F");

  if (mode === "incline_min_angle") {
    if (mu == null) return null;
    const deg = round((Math.atan(mu) * 180) / Math.PI, 1);
    return { value: deg, unit: "deg", text: `${deg}°` };
  }

  if (mode === "incline_static_slide") {
    if (theta == null || mu == null) return null;
    const slides = Math.tan(theta) > mu;
    return {
      text: slides ? "Yes, it will slide" : "No, it remains at rest",
      value: slides ? 1 : 0,
      unit: "boolean",
    };
  }

  if (theta == null || mu == null) return null;
  if (F != null) {
    const N = m * g * Math.cos(theta) + F * Math.sin(theta);
    const f = mu * N;
    const a = (F * Math.cos(theta) - m * g * Math.sin(theta) - f) / m;
    if (!Number.isFinite(a) || a <= 0) return null;
    return { value: round(a), unit: "m/s^2" };
  }
  const a = g * (Math.sin(theta) - mu * Math.cos(theta));
  if (!Number.isFinite(a) || a < 0) return null;
  return { value: round(a), unit: "m/s^2" };
}

export function buildInclineQuestion(
  spec: ReferenceSpec,
  mutated: MutatedInstance,
  shellIndex = 0
): { question_text: string; solution_steps: string[]; answer: string } {
  const mode = (spec.solve_expression as InclineSolveMode) ?? "incline_acceleration_down";
  const m = mutated.variables.find((v) => v.symbol === "m")?.value ?? 2;
  const theta = mutated.variables.find((v) => v.symbol === "theta")?.value;
  const mu =
    mutated.variables.find((v) => v.symbol === "mu")?.value ??
    mutated.variables.find((v) => v.symbol === "mu_s")?.value;
  const F = mutated.variables.find((v) => v.symbol === "F")?.value;
  const thetaDeg = theta != null ? round((theta * 180) / Math.PI, 0) : undefined;

  let question_text = spec.question_text;

  if (mode === "incline_static_slide" && thetaDeg != null && mu != null) {
    const shells = [
      `A block is at rest on a ${thetaDeg}° rough incline with μ_s = ${round(mu, 2)}. Will it slide? (g = 9.8 m/s²)`,
      `A package rests on a warehouse ramp inclined at ${thetaDeg}° (μ_s = ${round(mu, 2)}). Does it begin to slide?`,
    ];
    question_text = shells[shellIndex % shells.length];
  } else if (mode === "incline_min_angle" && mu != null) {
    const shells = [
      `Find the minimum angle for a block with μ = ${round(mu, 2)} to start sliding down an incline.`,
      `What is the smallest incline angle (in degrees) at which a block with coefficient of friction ${round(mu, 2)} will begin to slide?`,
    ];
    question_text = shells[shellIndex % shells.length];
  } else if (thetaDeg != null && mu != null && !F) {
    const shells = [
      `A block of mass ${round(m, 1)} kg is on a rough incline of ${thetaDeg}°. If μ = ${round(mu, 2)}, find the acceleration down the plane. (g = 9.8 m/s²)`,
      `An object of mass ${round(m, 1)} kg slides down a ${thetaDeg}° ramp with coefficient of friction ${round(mu, 2)}. Find acceleration. (g = 9.8 m/s²)`,
      `A ${round(m, 1)} kg crate on a ramp (${thetaDeg}°, μ = ${round(mu, 2)}) is released. What is its acceleration? (g = 9.8 m/s²)`,
    ];
    question_text = shells[shellIndex % shells.length];
  } else if (F != null && thetaDeg != null && mu != null) {
    question_text = `A ${round(m, 1)} kg block on a ${thetaDeg}° rough incline (μ = ${round(mu, 2)}) is pulled up by a horizontal force of ${round(F, 0)} N. Find acceleration up the plane. (g = 9.8 m/s²)`;
  }

  const ans = mutated.answer;
  const answer =
    ans.text ??
    (ans.unit === "deg" ? `${ans.value}°` : `${ans.value} ${ans.unit ?? ""}`.trim());

  const solution_steps =
    mode === "incline_static_slide"
      ? [
          "Compare tan θ with μ_s: sliding begins when tan θ > μ_s.",
          thetaDeg != null && mu != null
            ? `tan(${thetaDeg}°) = ${round(Math.tan(theta!), 2)}, μ_s = ${round(mu, 2)}`
            : "Substitute the given angle and μ_s.",
          `Answer: ${answer}`,
        ]
      : mode === "incline_min_angle"
        ? [
            "Minimum angle satisfies tan θ_min = μ.",
            mu != null ? `θ_min = arctan(${round(mu, 2)})` : "Use θ_min = arctan(μ).",
            `Answer: ${answer}`,
          ]
        : [
            "Along the plane: ma = mg sin θ − μmg cos θ.",
            `Values: m = ${round(m, 1)} kg, θ = ${thetaDeg ?? "—"}°, μ = ${mu ?? "—"}`,
            `Answer: ${answer}`,
          ];

  return { question_text, solution_steps, answer };
}
