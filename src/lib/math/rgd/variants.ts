import type { MathReasoningNodeTag, ReasoningGraph, ReasoningVariant } from "@/lib/math/rgd/types";
import { extractReasoningGraphHeuristic } from "@/lib/math/rgd/extract-graph";

const CALCULUS_VARIANTS: ReasoningVariant[] = [
  {
    id: "calc_sign_chart",
    label: "Sign chart → extrema",
    target: "maximum",
    path: ["derivative", "critical_points", "sign_chart", "comparison"],
    instruction:
      "Ask for maximum/minimum using a sign chart of f' — do NOT use the reference path derivative→second derivative test→answer.",
  },
  {
    id: "calc_am_gm",
    label: "AM-GM / inequality",
    target: "minimum",
    path: ["am_gm", "inequality", "comparison"],
    instruction:
      "Ask for an extremum using AM-GM or an inequality technique instead of calculus optimization.",
  },
  {
    id: "calc_substitution",
    label: "Substitution simplify",
    target: "expression",
    path: ["substitution", "algebra", "comparison"],
    instruction:
      "Use substitution or trigonometric identity to simplify before finding the target quantity — different chain from reference.",
  },
  {
    id: "calc_graph",
    label: "Graph interpretation",
    target: "comparison",
    path: ["graph_sketch", "derivative", "comparison"],
    instruction:
      "Ask a question answerable via graph sketching or geometric interpretation rather than mirroring the reference calculus steps.",
  },
];

const ALGEBRA_VARIANTS: ReasoningVariant[] = [
  {
    id: "alg_factor",
    label: "Factorization route",
    target: "roots",
    path: ["factorization", "algebra", "comparison"],
    instruction: "Solve via factorization instead of the reference method (e.g. quadratic formula or completing square).",
  },
  {
    id: "alg_complete_square",
    label: "Completing the square",
    target: "minimum",
    path: ["completing_square", "algebra", "comparison"],
    instruction: "Use completing the square to find vertex/minimum — not the reference algebraic path.",
  },
  {
    id: "alg_substitution",
    label: "Substitution",
    target: "expression",
    path: ["substitution", "algebra"],
    instruction: "Use a substitution to reduce the problem — different reasoning chain than reference.",
  },
];

const NUMBER_THEORY_VARIANTS: ReasoningVariant[] = [
  {
    id: "nt_modular",
    label: "Modular arithmetic",
    target: "remainder",
    path: ["modular_arithmetic", "divisibility"],
    instruction: "Use modular arithmetic instead of prime factorization or direct division from the reference.",
  },
  {
    id: "nt_prime",
    label: "Prime factorization",
    target: "count",
    path: ["prime_factorization", "divisibility", "comparison"],
    instruction: "Use prime factorization / fundamental theorem approach — different from reference divisibility chain.",
  },
];

const GEOMETRY_VARIANTS: ReasoningVariant[] = [
  {
    id: "geo_coordinate",
    label: "Coordinate geometry",
    target: "area",
    path: ["coordinate_geometry", "algebra", "comparison"],
    instruction: "Solve using coordinates and equations of lines/curves instead of synthetic geometry from the reference.",
  },
  {
    id: "geo_similarity",
    label: "Similarity / proportion",
    target: "ratio",
    path: ["similarity", "ratio", "comparison"],
    instruction: "Use similarity ratios instead of the reference geometric construction.",
  },
];

function isCalculus(body: string, concepts: string[]): boolean {
  const text = `${body} ${concepts.join(" ")}`.toLowerCase();
  return /derivativ|integral|extrema|maximum|minimum|critical|f'\(|optimize|curve/.test(text);
}

function isAlgebra(body: string, concepts: string[]): boolean {
  const text = `${body} ${concepts.join(" ")}`.toLowerCase();
  return /quadratic|polynomial|factor|equation|simplify|expand|algebra/.test(text);
}

function isNumberTheory(body: string, concepts: string[]): boolean {
  const text = `${body} ${concepts.join(" ")}`.toLowerCase();
  return /divisib|prime|remainder|modulo|gcd|lcm|multiple/.test(text);
}

function isGeometry(body: string, concepts: string[]): boolean {
  const text = `${body} ${concepts.join(" ")}`.toLowerCase();
  return /triangle|circle|angle|perpendicular|parallel|quadrilateral|area|perimeter/.test(text);
}

export function listVariantsForReference(refGraph: ReasoningGraph, body: string): ReasoningVariant[] {
  if (isCalculus(body, refGraph.concepts)) return CALCULUS_VARIANTS;
  if (isNumberTheory(body, refGraph.concepts)) return NUMBER_THEORY_VARIANTS;
  if (isGeometry(body, refGraph.concepts)) return GEOMETRY_VARIANTS;
  if (isAlgebra(body, refGraph.concepts)) return ALGEBRA_VARIANTS;
  return [
    {
      id: "generic_target",
      label: "Different target quantity",
      target: "comparison",
      path: ["algebra", "comparison"],
      instruction:
        "Change the final unknown (roots, range, count, proof, ratio) and use a different technique chain than the reference solution.",
    },
    {
      id: "generic_inequality",
      label: "Inequality approach",
      target: "comparison",
      path: ["inequality", "comparison"],
      instruction: "Use an inequality or bounding argument instead of mirroring the reference step order.",
    },
    {
      id: "generic_proof",
      label: "Proof-style target",
      target: "proof",
      path: ["proof", "theorem"],
      instruction: "Ask to prove a related statement using a different logical path while preserving core concepts.",
    },
  ];
}

export function pickReasoningVariant(opts: {
  refGraph: ReasoningGraph;
  body: string;
  attemptIndex: number;
  excludeIds?: string[];
}): ReasoningVariant {
  const variants = listVariantsForReference(opts.refGraph, opts.body).filter(
    (v) => !opts.excludeIds?.includes(v.id)
  );
  const idx = opts.attemptIndex % variants.length;
  return variants[idx] ?? variants[0];
}

export function buildReferenceGraph(opts: {
  body: string;
  solution_steps: string[];
  concepts?: string[];
}): ReasoningGraph {
  return extractReasoningGraphHeuristic(opts);
}
