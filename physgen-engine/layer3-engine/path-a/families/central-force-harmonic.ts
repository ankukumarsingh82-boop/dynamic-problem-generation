import type { ReferenceSpec, ReferenceVariable, MutatedInstance } from "../types";

function round(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

export function isCentralForceHarmonicText(body: string): boolean {
  const normalized = body.replace(/\$/g, "").replace(/\\/g, "");
  const hasPotential =
    /U\s*\(\s*r\s*\)\s*=|potential energy.*\br\b|kr\s*\^?\s*2\s*\/\s*2|kr²\/2|½\s*kr²|frac\{kr\^2\}\{2\}/i.test(
      normalized
    );
  const hasOrbit =
    /circular orbit|angular momentum|speed of the particle|which of the following/i.test(
      normalized
    );
  return hasPotential && hasOrbit;
}

export function defaultCentralForceVariables(): ReferenceVariable[] {
  return [
    { symbol: "m", quantity_kind: "mass", unit: "kg", role: "given", value: 2 },
    { symbol: "k", quantity_kind: "spring_constant", unit: "N/m", role: "given", value: 8 },
    { symbol: "R", quantity_kind: "length", unit: "m", role: "given", value: 1 },
  ];
}

export function solveCentralForceHarmonic(variables: ReferenceVariable[]): {
  v: number;
  L: number;
  correctOptions: string[];
} | null {
  const get = (sym: string) => variables.find((v) => v.symbol === sym)?.value;
  const m = get("m");
  const k = get("k");
  const R = get("R");
  if (m == null || k == null || R == null || m <= 0 || k <= 0 || R <= 0) return null;

  const v = Math.sqrt(k / m) * R;
  const L = Math.sqrt(m * k) * R * R;
  return { v: round(v), L: round(L), correctOptions: ["B", "C"] };
}

export function buildCentralForceMcq(
  spec: ReferenceSpec,
  mutated: MutatedInstance,
  shellIndex = 0
): { question_text: string; solution_steps: string[]; answer: string } {
  const get = (sym: string) => mutated.variables.find((v) => v.symbol === sym)?.value;
  const m = get("m") ?? 2;
  const k = get("k") ?? 8;
  const R = get("R") ?? 1;
  const solved = solveCentralForceHarmonic(mutated.variables);

  const shells = [
    () =>
      `The potential energy of a particle of mass ${round(m, 1)} kg at distance r from a fixed point O is U(r) = ½kr², where k = ${round(k, 1)} N/m. The particle moves in a circular orbit of radius R = ${round(R, 2)} m about O. If v is the speed and L is the magnitude of angular momentum about O, which statement(s) is/are true?`,
    () =>
      `A particle of mass ${round(m, 1)} kg has potential energy U(r) = (1/2)kr² with k = ${round(k, 1)} N/m. It executes uniform circular motion of radius R = ${round(R, 2)} m centred at O. Which relation(s) for speed v and angular momentum L are correct?`,
    () =>
      `For a particle of mass ${round(m, 1)} kg in the potential U(r) = kr²/2 (k = ${round(k, 1)} N/m), the circular orbit radius is R = ${round(R, 2)} m. Find which of the following expressions for v and L are valid.`,
  ];

  const stem = shells[shellIndex % shells.length]();

  const options = [
    `(A) v = √(k/${round(2 * m, 1)}) · R`,
    `(B) v = √(k/${round(m, 1)}) · R`,
    `(C) L = √(m·k) · R²`,
    `(D) L = √(m·k/2) · R²`,
  ];

  const question_text = `${stem}\n\n${options.join("\n")}`;

  const solution_steps = [
    "Differentiate U(r) = ½kr² to get the central force: F(r) = −dU/dr = −kr.",
    "For a circular orbit, equate |F| to centripetal force: kR = mv²/R ⇒ v = √(k/m)·R.",
    "Angular momentum: L = mvR = √(mk)·R².",
    solved
      ? `With m = ${round(m, 1)} kg, k = ${round(k, 1)} N/m, R = ${round(R, 2)} m: v = ${solved.v} m/s, L = ${solved.L} kg·m²/s.`
      : "Substitute the given values to verify options.",
    "Correct options: (B) and (C).",
  ];

  return {
    question_text,
    solution_steps,
    answer: solved ? `(B) and (C); v = ${solved.v} m/s, L = ${solved.L} kg·m²/s` : "(B) and (C)",
  };
}

export function centralForceReferenceSpec(
  id: string,
  body: string,
  sourceLabel: string,
  examTier: string
): ReferenceSpec {
  return {
    id,
    source_label: sourceLabel,
    exam_tier: examTier,
    topic: "mechanics",
    subtopic: "central_force_harmonic",
    concept_family: "central_force_harmonic",
    question_text: body,
    variables: defaultCentralForceVariables(),
    unknown_symbol: "v",
    equations_latex: ["F = -dU/dr = -kr", "kR = mv^2/R", "L = mvR"],
    symbolic_solution: "v = sqrt(k/m)*R; L = sqrt(m*k)*R^2",
    solve_expression: "central_force_harmonic_orbit",
    answer: { text: "B and C", value: "" },
    solution_steps: [
      "F(r) = -dU/dr = -kr",
      "Circular orbit: kR = mv²/R",
      "L = mvR",
    ],
    mutations: ["numeric", "context_reword"],
  };
}
