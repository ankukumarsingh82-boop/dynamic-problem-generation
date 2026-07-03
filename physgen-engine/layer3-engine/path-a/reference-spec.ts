import type { ReferenceSpec, ReferenceVariable, MutatedInstance, MutationKind } from "./types";
import {
  buildCentralForceMcq,
  solveCentralForceHarmonic,
} from "./families/central-force-harmonic";
import {
  buildInclineQuestion,
  detectInclineSolveMode,
  solveIncline,
  type InclineSolveMode,
} from "./families/incline-friction";

function round(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

function perturb(value: number, pct = 0.35): number {
  const delta = value * pct * (Math.random() * 2 - 1);
  return Math.max(value * 0.4, value + delta);
}

export function ppcfToReferenceSpec(ppcf: {
  id: string;
  metadata: { source_label?: string; exam_tier: string; topic: string; subtopic?: string };
  variables: ReferenceVariable[];
  equations: { latex: string }[];
  solution: {
    symbolic_result: string;
    numeric_result?: { value: number; unit?: string };
  };
  surface?: { question_text?: string; solution_narrative?: string[] };
}): ReferenceSpec {
  const unknown = ppcf.variables.find((v) => v.role === "unknown")?.symbol ?? "a";
  const subtopic = ppcf.metadata.subtopic ?? "general";
  let family: ReferenceSpec["concept_family"] = "generic";
  if (subtopic.includes("incline") || subtopic.includes("friction")) {
    family = "incline_friction";
  }

  return {
    id: ppcf.id,
    source_label: ppcf.metadata.source_label ?? ppcf.id,
    exam_tier: ppcf.metadata.exam_tier,
    topic: ppcf.metadata.topic,
    subtopic,
    concept_family: family,
    question_text: ppcf.surface?.question_text ?? "",
    variables: ppcf.variables,
    unknown_symbol: unknown,
    equations_latex: ppcf.equations.map((e) => e.latex),
    symbolic_solution: ppcf.solution.symbolic_result,
    solve_expression:
      family === "incline_friction"
        ? "incline_acceleration_down"
        : ppcf.solution.symbolic_result,
    answer: {
      value: ppcf.solution.numeric_result?.value ?? "",
      unit: ppcf.solution.numeric_result?.unit,
    },
    solution_steps: ppcf.surface?.solution_narrative ?? [],
    mutations: ["numeric", "context_reword"],
  };
}

export function layer1ToReferenceSpec(q: {
  id: string;
  source: string;
  exam_tier: string;
  topic: string;
  subtopic: string;
  body: string;
  given?: Record<string, number>;
  official_answer: string;
  computed_answer?: string;
  solution_steps?: string[];
}): ReferenceSpec {
  const given = q.given ?? {};
  const variables: ReferenceVariable[] = [];
  if (given.m_kg != null) {
    variables.push({ symbol: "m", quantity_kind: "mass", unit: "kg", role: "given", value: given.m_kg });
  }
  if (given.theta_deg != null) {
    variables.push({
      symbol: "theta",
      quantity_kind: "angle",
      unit: "rad",
      role: "given",
      value: (given.theta_deg * Math.PI) / 180,
    });
  }
  if (given.mu != null) {
    variables.push({ symbol: "mu", quantity_kind: "coefficient_of_friction", unit: "1", role: "given", value: given.mu });
  }
  if (given.mu_s != null) {
    variables.push({ symbol: "mu_s", quantity_kind: "coefficient_of_friction", unit: "1", role: "given", value: given.mu_s });
  }
  if (given.g_m_s2 != null) {
    variables.push({ symbol: "g", quantity_kind: "acceleration", unit: "m/s^2", role: "constant", value: given.g_m_s2 });
  }
  if (given.F_horizontal_N != null) {
    variables.push({ symbol: "F", quantity_kind: "force", unit: "N", role: "given", value: given.F_horizontal_N });
  }

  const family: ReferenceSpec["concept_family"] = q.subtopic.includes("incline")
    ? "incline_friction"
    : "generic";

  const solveMode = detectInclineSolveMode(q.body);
  const numAnswer = parseFloat(String(q.computed_answer ?? q.official_answer).replace(/[^\d.-]/g, ""));

  return {
    id: q.id,
    source_label: q.source,
    exam_tier: q.exam_tier,
    topic: q.topic,
    subtopic: q.subtopic,
    concept_family: family,
    question_text: q.body,
    variables,
    unknown_symbol: solveMode === "incline_min_angle" ? "theta" : "a",
    equations_latex:
      solveMode === "incline_static_slide"
        ? ["tan θ > μ_s → slides"]
        : solveMode === "incline_min_angle"
          ? ["tan θ_min = μ"]
          : ["a = g(sinθ − μcosθ)"],
    symbolic_solution:
      solveMode === "incline_static_slide"
        ? "tan(theta) > mu_s"
        : solveMode === "incline_min_angle"
          ? "theta_min = atan(mu)"
          : "a = g*(sin(theta) - mu*cos(theta))",
    solve_expression: solveMode,
    answer: {
      value: Number.isFinite(numAnswer) ? numAnswer : q.official_answer,
      unit: "m/s^2",
      text: q.official_answer,
    },
    solution_steps: q.solution_steps ?? [],
    mutations: ["numeric", "context_reword"],
  };
}

export function mutateSpec(spec: ReferenceSpec, kind: MutationKind = "numeric"): MutatedInstance | null {
  const vars = spec.variables.map((v) => ({ ...v }));

  if (kind === "numeric") {
    for (const v of vars) {
      if (v.role === "given" && v.value != null && v.symbol !== "theta") {
        v.value = round(perturb(v.value), v.symbol === "m" ? 1 : 2);
      }
      if (v.symbol === "theta" && v.value != null) {
        const deg = (v.value * 180) / Math.PI;
        const newDeg = Math.min(50, Math.max(15, deg + (Math.random() * 16 - 8)));
        v.value = (newDeg * Math.PI) / 180;
      }
    }
    // Ensure central-force specs always have m, k, R to mutate
    if (spec.concept_family === "central_force_harmonic") {
      for (const sym of ["m", "k", "R"] as const) {
        if (!vars.some((v) => v.symbol === sym)) {
          const defaults = { m: 2, k: 8, R: 1 };
          vars.push({
            symbol: sym,
            quantity_kind: sym === "m" ? "mass" : sym === "k" ? "spring_constant" : "length",
            unit: sym === "m" ? "kg" : sym === "k" ? "N/m" : "m",
            role: "given",
            value: defaults[sym],
          });
        }
      }
    }
  }

  const solved = forwardSolveSpec({ ...spec, variables: vars });
  if (!solved) return null;

  return { variables: vars, answer: solved, mutation: kind };
}

export function forwardSolveSpec(spec: ReferenceSpec): ReferenceSpec["answer"] | null {
  if (spec.concept_family === "central_force_harmonic" || spec.solve_expression === "central_force_harmonic_orbit") {
    const solved = solveCentralForceHarmonic(spec.variables);
    if (!solved) return null;
    return {
      value: solved.v,
      unit: "m/s",
      text: `(B) and (C); v = ${solved.v} m/s, L = ${solved.L} kg·m²/s`,
    };
  }

  const inclineModes: InclineSolveMode[] = [
    "incline_acceleration_down",
    "incline_static_slide",
    "incline_min_angle",
  ];
  if (
    inclineModes.includes(spec.solve_expression as InclineSolveMode) ||
    spec.concept_family === "incline_friction"
  ) {
    const mode =
      (inclineModes.includes(spec.solve_expression as InclineSolveMode)
        ? spec.solve_expression
        : detectInclineSolveMode(spec.question_text)) as InclineSolveMode;
    return solveIncline(mode, spec.variables);
  }

  if (typeof spec.answer.value === "number" && spec.answer.value !== 0) {
    return { value: spec.answer.value, unit: spec.answer.unit };
  }
  if (spec.answer.text) return spec.answer;
  return null;
}

export function buildQuestionFromMutation(
  spec: ReferenceSpec,
  mutated: MutatedInstance,
  shellIndex = 0
): { question_text: string; solution_steps: string[]; answer: string } {
  if (spec.concept_family === "central_force_harmonic") {
    return buildCentralForceMcq(spec, mutated, shellIndex);
  }

  if (spec.concept_family === "incline_friction") {
    return buildInclineQuestion(spec, mutated, shellIndex);
  }

  const ans = mutated.answer;
  const answer =
    ans.text ??
    (ans.unit === "deg" ? `${ans.value}°` : `${ans.value} ${ans.unit ?? ""}`.trim());

  return {
    question_text: spec.question_text,
    solution_steps: [`Answer: ${answer}`],
    answer,
  };
}

export function noveltyScore(
  referenceText: string,
  candidateText: string,
  referenceAnswer: string,
  candidateAnswer: string
): number {
  const words = (s: string) => new Set(s.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  const a = words(referenceText);
  const b = words(candidateText);
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const textOverlap = a.size ? inter / a.size : 0;
  const ansSame = referenceAnswer.trim() === candidateAnswer.trim();
  const structural = 1 - textOverlap;
  const numericNovel = ansSame ? 0.3 : 1;
  return round((structural * 0.6 + numericNovel * 0.4) * 100, 0);
}
