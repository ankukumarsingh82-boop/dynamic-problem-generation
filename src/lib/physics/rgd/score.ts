import type { ReasoningGraph, ReasoningNodeTag, ReasoningVariant } from "@/lib/physics/rgd/types";

function jaccard(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  if (!setA.size && !setB.size) return 1;
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union ? inter / union : 0;
}

/** Kendall-like order similarity: fraction of adjacent pairs preserved */
function orderSimilarity(a: ReasoningNodeTag[], b: ReasoningNodeTag[]): number {
  if (!a.length || !b.length) return 0;
  const pairsA = new Set(a.slice(0, -1).map((_, i) => `${a[i]}>${a[i + 1]}`));
  const pairsB = new Set(b.slice(0, -1).map((_, i) => `${b[i]}>${b[i + 1]}`));
  if (!pairsA.size && !pairsB.size) return 1;
  let match = 0;
  for (const p of pairsA) {
    if (pairsB.has(p)) match++;
  }
  const union = new Set([...pairsA, ...pairsB]).size;
  return union ? match / union : 0;
}

/**
 * Reasoning Graph Diversity score 0–5.
 * 0 = identical path, 5 = entirely different assessment pathway (same concepts possible).
 */
export function computeRgdScore(ref: ReasoningGraph, gen: ReasoningGraph): number {
  const nodeSim = jaccard(ref.nodes, gen.nodes);
  const orderSim = orderSimilarity(ref.node_order, gen.node_order);
  const targetSame = ref.target === gen.target ? 1 : 0;
  const conceptSim = jaccard(ref.concepts, gen.concepts);

  const similarity = 0.35 * nodeSim + 0.3 * orderSim + 0.2 * targetSame + 0.15 * conceptSim;
  const diversity = (1 - similarity) * 5;
  return Math.min(5, Math.max(0, Math.round(diversity)));
}

/** Concept Preservation Score 0–1 */
export function computeCps(ref: ReasoningGraph, gen: ReasoningGraph): number {
  if (!ref.concepts.length) {
    return jaccard(ref.nodes, gen.nodes);
  }
  return jaccard(ref.concepts, gen.concepts);
}

/** World Mutation Score 0–1 */
export function computeWms(ref: ReasoningGraph, gen: ReasoningGraph): number {
  if (!ref.world_hint && !gen.world_hint) return 0;
  if (ref.world_hint === gen.world_hint) return 0;
  return 1;
}

export function formatRgdFeedback(
  ref: ReasoningGraph,
  gen: ReasoningGraph,
  score: number,
  minScore: number
): string {
  return [
    `RGD GATE FAILED (score ${score}, need ≥${minScore}): reasoning path too similar to reference.`,
    `Reference path: ${ref.node_order.join(" → ")} (target: ${ref.target})`,
    `Generated path: ${gen.node_order.join(" → ")} (target: ${gen.target})`,
    "Use a DIFFERENT derivation chain while testing the same concepts — change the assessment target or intermediate laws used.",
  ].join("\n");
}
