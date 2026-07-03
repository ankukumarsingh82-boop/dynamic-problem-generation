import { chatCompletion } from "@/lib/ai/chat";
import { getLayer1Question, loadPpcfForQuestion } from "@/lib/physics/layer1";
import type { UploadedReference } from "@/generation/types";
import type { PhysicsExamTier } from "@/physics/types";
import {
  layer1ToReferenceSpec,
  ppcfToReferenceSpec,
  type ReferenceSpec,
} from "@physgen/layer3-engine/path-a/index";
import {
  centralForceReferenceSpec,
  isCentralForceHarmonicText,
  defaultCentralForceVariables,
} from "@physgen/layer3-engine/path-a/families/central-force-harmonic";
import {
  detectInclineSolveMode,
  isInclineFrictionText,
} from "@physgen/layer3-engine/path-a/families/incline-friction";
import type { ReferenceVariable } from "@physgen/layer3-engine/path-a/types";

function detectConceptFamily(body: string, llmFamily?: string): ReferenceSpec["concept_family"] {
  if (isCentralForceHarmonicText(body)) return "central_force_harmonic";
  if (isInclineFrictionText(body) || llmFamily === "incline_friction") return "incline_friction";
  if (llmFamily === "central_force_harmonic") return "central_force_harmonic";
  return (llmFamily as ReferenceSpec["concept_family"]) ?? "generic";
}

function heuristicSpecFromBody(
  ref: UploadedReference,
  examTier: PhysicsExamTier,
  topicSlug: string
): ReferenceSpec | null {
  if (isCentralForceHarmonicText(ref.body)) {
    return centralForceReferenceSpec(ref.id, ref.body, ref.source_file, examTier);
  }
  if (isInclineFrictionText(ref.body)) {
    return layer1ToReferenceSpec({
      id: ref.id,
      source: ref.source_file,
      exam_tier: examTier,
      topic: "mechanics",
      subtopic: topicSlug.replace(/-/g, "_"),
      body: ref.body,
      given: inferGivenFromBody(ref.body),
      official_answer: inferAnswerFromBody(ref.body) ?? "see solution",
      solution_steps: [],
    });
  }
  return null;
}

function inferVariablesFromBody(body: string): ReferenceVariable[] {
  const vars: ReferenceVariable[] = [];
  const mass = body.match(/(\d+(?:\.\d+)?)\s*kg\b/i);
  if (mass) {
    vars.push({
      symbol: "m",
      quantity_kind: "mass",
      unit: "kg",
      role: "given",
      value: parseFloat(mass[1]),
    });
  }

  const angle =
    body.match(/(\d+(?:\.\d+)?)\s*(?:°|degrees?|deg)\b/i) ??
    body.match(/angle\s*(?:of)?\s*(\d+(?:\.\d+)?)/i) ??
    body.match(/(\d+(?:\.\d+)?)\s*[- ]degree/i);
  if (angle) {
    const deg = parseFloat(angle[1]);
    vars.push({
      symbol: "theta",
      quantity_kind: "angle",
      unit: "rad",
      role: "given",
      value: (deg * Math.PI) / 180,
    });
  }

  const mu =
    body.match(/μ\s*[=:]\s*(\d+(?:\.\d+)?)/i) ??
    body.match(/(?:coefficient of friction|friction)\s*(?:is|=|:)?\s*(\d+(?:\.\d+)?)/i) ??
    body.match(/mu[_k]?\s*[=:]\s*(\d+(?:\.\d+)?)/i);
  if (mu) {
    vars.push({
      symbol: "mu",
      quantity_kind: "coefficient_of_friction",
      unit: "1",
      role: "given",
      value: parseFloat(mu[1]),
    });
  }

  const force = body.match(/(\d+(?:\.\d+)?)\s*N\b.*horizontal/i) ?? body.match(/horizontal force.*?(\d+(?:\.\d+)?)\s*N/i);
  if (force) {
    vars.push({
      symbol: "F",
      quantity_kind: "force",
      unit: "N",
      role: "given",
      value: parseFloat(force[1]),
    });
  }

  if (!vars.some((v) => v.symbol === "g")) {
    const gMatch = body.match(/g\s*=\s*(\d+(?:\.\d+)?)/i);
    vars.push({
      symbol: "g",
      quantity_kind: "acceleration",
      unit: "m/s^2",
      role: "constant",
      value: gMatch ? parseFloat(gMatch[1]) : 9.8,
    });
  }

  return vars;
}

function normalizeThetaVariables(variables: ReferenceVariable[]): ReferenceVariable[] {
  return variables.map((v) => {
    if (v.symbol !== "theta" || v.value == null) return v;
    // LLM sometimes returns degrees in the value field
    if (v.value > 0.5 && v.value <= 90) {
      return { ...v, value: (v.value * Math.PI) / 180 };
    }
    return v;
  });
}

function mergeVariables(llm: ReferenceVariable[], inferred: ReferenceVariable[]): ReferenceVariable[] {
  const bySymbol = new Map<string, ReferenceVariable>();
  for (const v of inferred) bySymbol.set(v.symbol, v);
  for (const v of normalizeThetaVariables(llm)) {
    const prev = bySymbol.get(v.symbol);
    if (v.symbol === "theta" && v.value != null && v.value < 0.15 && prev?.value != null && prev.value >= 0.15) {
      continue;
    }
    bySymbol.set(v.symbol, v);
  }
  return [...bySymbol.values()];
}

function enrichReferenceSpec(spec: ReferenceSpec, body: string): ReferenceSpec {
  const family = detectConceptFamily(body, spec.concept_family);

  if (family === "central_force_harmonic") {
    const base = centralForceReferenceSpec(spec.id, body, spec.source_label, spec.exam_tier);
    const merged = mergeVariables(spec.variables ?? [], defaultCentralForceVariables());
    return {
      ...base,
      ...spec,
      concept_family: "central_force_harmonic",
      solve_expression: "central_force_harmonic_orbit",
      question_text: body,
      variables: merged.length ? merged : defaultCentralForceVariables(),
      mutations: spec.mutations ?? ["numeric", "context_reword"],
    };
  }

  const inferred = inferVariablesFromBody(body);
  const variables = mergeVariables(spec.variables ?? [], inferred);

  const isIncline = family === "incline_friction";
  const solveMode = detectInclineSolveMode(body);

  return {
    ...spec,
    question_text: spec.question_text || body,
    concept_family: isIncline ? "incline_friction" : family,
    solve_expression: isIncline ? solveMode : spec.solve_expression,
    variables,
    mutations: spec.mutations ?? ["numeric", "context_reword"],
  };
}

export async function resolveReferenceSpec(opts: {
  topicSlug: string;
  referenceId: string;
  uploaded?: UploadedReference;
  examTier: PhysicsExamTier;
}): Promise<ReferenceSpec | null> {
  if (opts.uploaded) {
    return extractSpecFromUpload(opts.uploaded, opts.examTier, opts.topicSlug);
  }

  const q = getLayer1Question(opts.topicSlug, opts.referenceId);
  if (!q) return null;

  const ppcf = loadPpcfForQuestion(opts.topicSlug, opts.referenceId);
  if (ppcf) {
    return ppcfToReferenceSpec(ppcf as Parameters<typeof ppcfToReferenceSpec>[0]);
  }

  return layer1ToReferenceSpec(q);
}

async function extractSpecFromUpload(
  ref: UploadedReference,
  examTier: PhysicsExamTier,
  topicSlug: string
): Promise<ReferenceSpec | null> {
  const heuristic = heuristicSpecFromBody(ref, examTier, topicSlug);
  if (heuristic) {
    return enrichReferenceSpec(heuristic, ref.body);
  }

  const system = `You extract physics problem structure for a neuro-symbolic generator.
Return ONLY valid JSON with this shape:
{
  "id": "upload-id",
  "source_label": "uploaded",
  "exam_tier": "${examTier}",
  "topic": "mechanics",
  "subtopic": "inclined_plane_friction",
  "concept_family": "incline_friction|central_force_harmonic|projectile|pulley|generic",
  "question_text": "...",
  "variables": [{"symbol":"m","quantity_kind":"mass","unit":"kg","role":"given","value":2}],
  "unknown_symbol": "a",
  "equations_latex": ["..."],
  "symbolic_solution": "a = g*(sin(theta)-mu*cos(theta))",
  "solve_expression": "incline_acceleration_down",
  "answer": {"value": 3.2, "unit": "m/s^2"},
  "solution_steps": ["step1","step2"],
  "mutations": ["numeric","context_reword"]
}
Use radians for theta in variables. If static friction question, answer.text may be "No, it remains at rest".`;

  try {
    const raw = await chatCompletion({
      system,
      user: `Extract ReferenceSpec from this physics question:\n\n${ref.body}`,
      temperature: 0.1,
      maxTokens: 1500,
    });

    const json = JSON.parse(raw.replace(/```json\n?|\n?```/g, "").trim()) as ReferenceSpec;
    json.id = ref.id;
    json.source_label = ref.source_file;
    return enrichReferenceSpec(json, ref.body);
  } catch {
    if (isCentralForceHarmonicText(ref.body)) {
      return enrichReferenceSpec(
        centralForceReferenceSpec(ref.id, ref.body, ref.source_file, examTier),
        ref.body
      );
    }
    const fallback = layer1ToReferenceSpec({
      id: ref.id,
      source: ref.source_file,
      exam_tier: examTier,
      topic: "mechanics",
      subtopic: topicSlug.replace(/-/g, "_"),
      body: ref.body,
      given: inferGivenFromBody(ref.body),
      official_answer: inferAnswerFromBody(ref.body) ?? "see solution",
      solution_steps: [],
    });
    return enrichReferenceSpec(fallback, ref.body);
  }
}

function inferGivenFromBody(body: string): Record<string, number> {
  const given: Record<string, number> = {};
  const mass = body.match(/(\d+(?:\.\d+)?)\s*kg\b/i);
  if (mass) given.m_kg = parseFloat(mass[1]);
  const angle = body.match(/(\d+(?:\.\d+)?)\s*(?:°|degrees?|deg)\b/i);
  if (angle) given.theta_deg = parseFloat(angle[1]);
  const muS = body.match(/μ[_s]\s*=\s*(\d+(?:\.\d+)?)|mu[_s]\s*=\s*(\d+(?:\.\d+)?)/i);
  if (muS) given.mu_s = parseFloat(muS[1] ?? muS[2]);
  const mu = body.match(/(?:\bμ\s*=\s*|\bmu\s*=\s*)(\d+(?:\.\d+)?)|coefficient of friction.*?(\d+(?:\.\d+)?)/i);
  if (mu && !given.mu_s) given.mu = parseFloat(mu[1] ?? mu[2]);
  const g = body.match(/g\s*=\s*(\d+(?:\.\d+)?)/i);
  given.g_m_s2 = g ? parseFloat(g[1]) : 9.8;
  return given;
}

function inferAnswerFromBody(body: string): string | undefined {
  const ans = body.match(/answer\s*[:=]\s*([^\n.]+)/i);
  return ans?.[1]?.trim();
}
