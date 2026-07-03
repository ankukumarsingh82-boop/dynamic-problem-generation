import type { ReasoningGraph, ReasoningNodeTag, ReasoningVariant } from "@/lib/physics/rgd/types";
import { extractReasoningGraphHeuristic } from "@/lib/physics/rgd/extract-graph";

const CENTRAL_FORCE_VARIANTS: ReasoningVariant[] = [
  {
    id: "cf_period",
    label: "Small oscillation → period",
    target: "period",
    path: ["potential", "effective_potential", "oscillation", "period"],
    instruction:
      "Ask for the time period of small radial oscillations about the circular orbit. Use effective potential or Taylor expansion — do NOT use the reference path force→centripetal→velocity→L.",
  },
  {
    id: "cf_stability",
    label: "Stability criterion",
    target: "stability",
    path: ["potential", "effective_potential", "stability", "equilibrium"],
    instruction:
      "Ask whether the circular orbit is stable under small perturbations. Use second derivative of effective potential or equivalent — different chain from reference.",
  },
  {
    id: "cf_frequency",
    label: "Angular frequency",
    target: "frequency",
    path: ["potential", "oscillation", "frequency"],
    instruction:
      "Ask for angular frequency of small oscillations about the orbit. Do not replicate force→centripetal→v→L sequence.",
  },
  {
    id: "cf_work_escape",
    label: "Work-energy / escape",
    target: "escape",
    path: ["potential", "energy", "work_energy", "escape"],
    instruction:
      "Ask for escape speed or energy condition from the given potential. Use energy methods, not centripetal=gradient force route.",
  },
  {
    id: "cf_ratio",
    label: "Compare quantities",
    target: "ratio",
    path: ["potential", "energy", "comparison", "ratio"],
    instruction:
      "Ask to compare two physical quantities (e.g. kinetic vs potential at orbit). Use energy or virial-style reasoning, not the reference MCQ path.",
  },
];

const INCLINE_VARIANTS: ReasoningVariant[] = [
  {
    id: "inc_energy",
    label: "Work-energy on incline",
    target: "velocity",
    path: ["incline", "energy", "work_energy", "velocity"],
    instruction:
      "Use work-energy theorem along the incline instead of Newton's law component resolution.",
  },
  {
    id: "inc_min_angle",
    label: "Critical angle",
    target: "comparison",
    path: ["incline", "friction", "normal_force", "comparison"],
    instruction:
      "Ask for minimum/maximum angle for sliding or tipping — friction limit reasoning.",
  },
  {
    id: "inc_time",
    label: "Time down incline",
    target: "period",
    path: ["incline", "acceleration", "period"],
    instruction:
      "Ask for time to slide a given distance — kinematics after finding acceleration by a different emphasis.",
  },
];

function isCentralForce(body: string, concepts: string[]): boolean {
  const text = `${body} ${concepts.join(" ")}`.toLowerCase();
  return (
    /central\s+force|U\s*\(\s*r\s*\)|kr\^2|harmonic.*orbit|circular\s+orbit.*potential/.test(
      text
    ) || concepts.some((c) => /central|circular/.test(c.toLowerCase()))
  );
}

function isIncline(body: string, concepts: string[]): boolean {
  const text = `${body} ${concepts.join(" ")}`.toLowerCase();
  return /incline|inclined|friction.*plane|plane.*friction/.test(text);
}

export function listVariantsForReference(refGraph: ReasoningGraph, body: string): ReasoningVariant[] {
  if (isCentralForce(body, refGraph.concepts)) return CENTRAL_FORCE_VARIANTS;
  if (isIncline(body, refGraph.concepts)) return INCLINE_VARIANTS;
  return [
    {
      id: "generic_target",
      label: "Different target quantity",
      target: "comparison",
      path: ["energy", "comparison"],
      instruction:
        "Change the final unknown asked (e.g. period, stability, ratio, work) and use a different law chain than the reference solution.",
    },
    {
      id: "generic_energy",
      label: "Energy approach",
      target: "energy",
      path: ["energy", "work_energy"],
      instruction: "Solve using work-energy or conservation laws instead of mirroring the reference step order.",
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

export function variantTooSimilarToRef(
  variant: ReasoningVariant,
  refGraph: ReasoningGraph
): boolean {
  if (variant.target === refGraph.target) {
    const overlap = variant.path.filter((p) => refGraph.node_order.includes(p)).length;
    if (overlap >= variant.path.length - 1) return true;
  }
  return false;
}

export function buildReferenceGraph(opts: {
  body: string;
  solution_steps: string[];
  concepts?: string[];
}): ReasoningGraph {
  return extractReasoningGraphHeuristic(opts);
}
