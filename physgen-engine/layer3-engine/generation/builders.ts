import { randomUUID } from "node:crypto";
import type { PPCF, ReasoningTemplate, TeacherGenerationIntent } from "../../src/types/ppcf.js";
import {
  forwardSolveInclineFriction,
  pickQuestionShell,
  solveCriticalAngle,
  solveMotionUpHorizontalForce,
  solveStaticCheck,
  sampleStaticCheckParams,
} from "../solvers/forward-solve.js";
import { sampleParameters } from "../constraints/sampler.js";

function round(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

function deg(rad: number): number {
  return Math.round((rad * 180) / Math.PI);
}

export function buildPpcfFromTemplate(
  template: ReasoningTemplate,
  intent: TeacherGenerationIntent,
  params: Record<string, number>,
  solveValues: Record<string, number>,
  answerText?: string
): PPCF {
  const variant = template.variant ?? "acceleration_down";
  const base = {
    id: randomUUID(),
    version: "1.0" as const,
    metadata: {
      exam_tier: intent.exam_tier,
      topic: intent.topic,
      subtopic: template.topics[1],
      difficulty: intent.difficulty,
      format: intent.format,
      template_ids: [template.id],
    },
    reasoning: template.pattern_graph ?? { nodes: [], edges: [] },
  };

  if (variant === "static_check") {
    const theta = params.theta;
    const mu_s = params.mu_s;
    const slides = solveValues.slides === 1;
    const text = answerText ?? (slides ? "Yes, it will slide" : "No, it remains at rest");
    const shells = template.question_shells ?? [
      "A block is at rest on a {theta_deg}° incline. μ_s = {mu_s}. Will it slide?",
    ];
    return {
      ...base,
      metadata: { ...base.metadata, format: "short_answer" },
      scene: {
        bodies: [
          { id: "block", kind: "rigid_body", label: "block" },
          { id: "ramp", kind: "rigid_body", label: "incline" },
        ],
        interactions: [
          { id: "weight", kind: "force", from: "earth", to: "block", law_ref: "newton_gravitation" },
          { id: "static_friction", kind: "force", from: "ramp", to: "block", law_ref: "static_friction" },
        ],
        topology: ["incline"],
        diagram_spec: { type: "fbd" },
      },
      variables: [
        { symbol: "theta", quantity_kind: "angle", unit: "rad", role: "given", value: theta },
        { symbol: "mu_s", quantity_kind: "coefficient_of_friction", unit: "1", role: "given", value: round(mu_s, 2) },
        { symbol: "g", quantity_kind: "acceleration", unit: "m/s^2", role: "constant", value: 9.8 },
      ],
      equations: [
        { id: "eq1", latex: "\\tan\\theta \\stackrel{?}{\\leq} \\mu_s", sympy: "tan(theta) <= mu_s", domain: "mechanics" },
      ],
      assumptions: ["block at rest initially"],
      constraints: { physical: ["compare tan(theta) with mu_s"] },
      solution: {
        symbolic_result: "slides if tan(theta) > mu_s",
        numeric_result: { value: slides ? 1 : 0, unit: slides ? "slides" : "at_rest" },
        executable: {
          language: "python",
          code: "def solve(theta, mu_s):\n    import math\n    slides = math.tan(theta) > mu_s\n    return {'slides': slides}\n",
        },
      },
      surface: {
        question_text: pickQuestionShell(shells, { theta_deg: deg(theta), mu_s: round(mu_s, 2) }),
        solution_narrative: [
          `tan ${deg(theta)}° = ${round(Math.tan(theta), 3)}`,
          `μ_s = ${round(mu_s, 2)}`,
          text,
        ],
      },
    };
  }

  if (variant === "critical_angle") {
    const mu = params.mu;
    const thetaDeg = round(solveValues.theta_crit_deg ?? 0, 1);
    const shells = template.question_shells ?? ["Find the minimum angle for μ = {mu}."];
    return {
      ...base,
      scene: {
        bodies: [{ id: "block", kind: "rigid_body", label: "block" }, { id: "ramp", kind: "rigid_body", label: "incline" }],
        interactions: [{ id: "friction", kind: "force", from: "ramp", to: "block", law_ref: "static_friction" }],
        topology: ["incline"],
        diagram_spec: { type: "fbd" },
      },
      variables: [
        { symbol: "mu", quantity_kind: "coefficient_of_friction", unit: "1", role: "given", value: round(mu, 2) },
        { symbol: "theta_crit", quantity_kind: "angle", unit: "deg", role: "unknown", value: thetaDeg },
      ],
      equations: [{ id: "eq1", latex: "\\tan\\theta_{crit} = \\mu", domain: "mechanics" }],
      assumptions: ["limiting equilibrium"],
      constraints: { physical: ["mu > 0"] },
      solution: {
        symbolic_result: "theta_crit = arctan(mu)",
        numeric_result: { value: thetaDeg, unit: "deg" },
        executable: {
          language: "python",
          code: "def solve(mu):\n    import math\n    return {'theta_crit_deg': math.degrees(math.atan(mu))}\n",
        },
      },
      surface: {
        question_text: pickQuestionShell(shells, { mu: round(mu, 2) }),
        solution_narrative: ["tan θ = μ", `θ = arctan(${round(mu, 2)}) ≈ ${thetaDeg}°`],
      },
    };
  }

  if (variant === "motion_up_horizontal_force") {
    const m = round(params.m, 1);
    const theta = params.theta;
    const mu = round(params.mu, 2);
    const F = round(params.F, 0);
    const a = round(solveValues.a ?? 0, 2);
    const shells = template.question_shells ?? [
      "A {m} kg block on a {theta_deg}° incline (μ = {mu}) is pulled by {F} N horizontally. Find acceleration up the plane.",
    ];
    return {
      ...base,
      scene: {
        bodies: [
          { id: "block", kind: "rigid_body", label: "block" },
          { id: "ramp", kind: "rigid_body", label: "incline" },
        ],
        interactions: [
          { id: "weight", kind: "force", from: "earth", to: "block", law_ref: "newton_gravitation" },
          { id: "friction", kind: "force", from: "ramp", to: "block", law_ref: "coulomb_friction" },
          { id: "applied", kind: "force", from: "agent", to: "block", law_ref: "external_force" },
        ],
        topology: ["incline", "horizontal_force"],
        diagram_spec: { type: "fbd" },
      },
      variables: [
        { symbol: "m", quantity_kind: "mass", unit: "kg", role: "given", value: m },
        { symbol: "theta", quantity_kind: "angle", unit: "rad", role: "given", value: theta },
        { symbol: "mu", quantity_kind: "coefficient_of_friction", unit: "1", role: "given", value: mu },
        { symbol: "F", quantity_kind: "force", unit: "N", role: "given", value: F },
        { symbol: "g", quantity_kind: "acceleration", unit: "m/s^2", role: "constant", value: 9.8 },
        { symbol: "a", quantity_kind: "acceleration", unit: "m/s^2", role: "unknown", value: a },
      ],
      equations: [
        {
          id: "eq1",
          latex: "F\\cos\\theta - mg\\sin\\theta - \\mu(mg\\cos\\theta + F\\sin\\theta) = ma",
          domain: "mechanics",
        },
      ],
      assumptions: ["horizontal pull", "friction opposes motion up plane"],
      constraints: { physical: ["a > 0"] },
      solution: {
        symbolic_result: "a = (F cosθ − mg sinθ − μN)/m",
        numeric_result: { value: a, unit: "m/s^2" },
        executable: { language: "python", code: "# see sample-q05" },
      },
      surface: {
        question_text: pickQuestionShell(shells, {
          m,
          theta_deg: deg(theta),
          mu,
          F,
        }),
        solution_narrative: ["N = mg cos θ + F sin θ", "f = μN", `a = ${a} m/s² up the plane`],
      },
    };
  }

  // acceleration_down (default)
  const m = round(params.m ?? 2, 1);
  const theta = params.theta;
  const mu = round(params.mu, 2);
  const g = params.g ?? 9.8;
  const a = round(solveValues.a ?? 0, 2);
  const shells = template.question_shells ?? [
    "A block of mass {m} kg is on a rough incline of angle {theta_deg}°. If μ = {mu}, find the acceleration down the plane. (g = {g} m/s²)",
  ];
  return {
    ...base,
    scene: {
      bodies: [
        { id: "block", kind: "rigid_body", label: "block" },
        { id: "ramp", kind: "rigid_body", label: "incline" },
      ],
      interactions: [
        { id: "weight", kind: "force", from: "earth", to: "block", law_ref: "newton_gravitation" },
        { id: "normal", kind: "force", from: "ramp", to: "block", law_ref: "newton_third" },
        { id: "friction", kind: "force", from: "ramp", to: "block", law_ref: "coulomb_friction" },
      ],
      topology: ["incline"],
      diagram_spec: { type: "fbd" },
    },
    variables: [
      { symbol: "m", quantity_kind: "mass", unit: "kg", role: "given", value: m },
      { symbol: "theta", quantity_kind: "angle", unit: "rad", role: "given", value: theta },
      { symbol: "mu", quantity_kind: "coefficient_of_friction", unit: "1", role: "given", value: mu },
      { symbol: "g", quantity_kind: "acceleration", unit: "m/s^2", role: "constant", value: g },
      { symbol: "a", quantity_kind: "acceleration", unit: "m/s^2", role: "unknown", value: a },
    ],
    equations: [
      { id: "eq1", latex: "N = mg\\cos\\theta", sympy: "N = m*g*cos(theta)", domain: "mechanics" },
      { id: "eq2", latex: "f = \\mu N", sympy: "f = mu * N", domain: "mechanics" },
      { id: "eq3", latex: "mg\\sin\\theta - f = ma", sympy: "m*g*sin(theta) - f = m*a", domain: "mechanics" },
    ],
    assumptions: ["kinetic friction", "block slides down"],
    constraints: { physical: ["a >= 0"], pedagogical: ["single_numeric_answer"] },
    solution: {
      symbolic_result: "a = g*(sin(theta) - mu*cos(theta))",
      numeric_result: { value: a, unit: "m/s^2" },
      executable: {
        language: "python",
        code: `def solve(m, theta, mu, g=${g}):\n    import math\n    return {'a': g * (math.sin(theta) - mu * math.cos(theta))}\n`,
      },
    },
    surface: {
      question_text: pickQuestionShell(shells, { m, theta_deg: deg(theta), mu, g }),
      solution_narrative: ["N = mg cos θ", "f = μN", "mg sin θ − f = ma", `a = ${a} m/s²`],
    },
  };
}

export function tryGenerateForTemplate(
  template: ReasoningTemplate,
  intent: TeacherGenerationIntent
): { params: Record<string, number>; values: Record<string, number>; answerText?: string } | null {
  const variant = template.variant ?? "acceleration_down";

  if (variant === "static_check") {
    for (let i = 0; i < 20; i++) {
      const params = sampleStaticCheckParams();
      const solve = solveStaticCheck({ theta: params.theta, mu_s: params.mu_s });
      if (solve.ok) {
        return { params, values: solve.values, answerText: solve.answerText };
      }
    }
    return null;
  }

  if (variant === "critical_angle") {
    const params = sampleParameters(template);
    const solve = solveCriticalAngle({ mu: params.mu });
    if (solve.ok) return { params, values: solve.values };
    return null;
  }

  if (variant === "motion_up_horizontal_force") {
    for (let i = 0; i < 30; i++) {
      const params = sampleParameters(template);
      const solve = solveMotionUpHorizontalForce({
        m: params.m,
        theta: params.theta,
        mu: params.mu,
        F: params.F,
      });
      if (solve.ok) return { params, values: solve.values };
    }
    return null;
  }

  for (let i = 0; i < 30; i++) {
    const params = sampleParameters(template);
    const solve = forwardSolveInclineFriction({
      m: params.m ?? 2,
      theta: params.theta,
      mu: params.mu,
      g: params.g,
    });
    if (solve.ok) return { params, values: solve.values };
  }
  return null;
}
