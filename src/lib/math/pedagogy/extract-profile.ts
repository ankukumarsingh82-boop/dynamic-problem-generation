import type { StructuralProfile, StructuralProfileSummary } from "@/lib/math/pedagogy/types";

const MATRIX_DIM_RE =
  /(\d{1,2})\s*(?:×|x|X|\*|\\times|by|times)\s*(\d{1,2})/gi;

const TOPIC_PATTERNS: [string, RegExp][] = [
  ["matrices", /\bmatrix|matrices\b/i],
  ["orthogonal", /\borthogonal\b/i],
  ["eigenvalue", /\beigen\s*values?\b/i],
  ["eigenvector", /\beigen\s*vectors?\b/i],
  ["jordan", /\bjordan\s*(form|normal)?\b/i],
  ["characteristic_polynomial", /\bcharacteristic\s+polynomial\b/i],
  ["determinant", /\bdeterminant|\bdet\s*\(/i],
  ["trace", /\btrace\b/i],
  ["commute", /\bcommut(e|ing|es|ation)\b/i],
  ["diagonal", /\bdiagonal\b/i],
  ["integral", /\bintegrat|\\int\b/i],
  ["derivative", /\bderivativ|differentiat/i],
  ["permutation", /\bpermutation\b/i],
  ["probability", /\bprobability|random\b/i],
  ["complex_numbers", /\bcomplex(\s+number)?s?|\bmodulus|\bconjugate|\\arg\b|\barg\s*\(/i],
  ["coordinate_geometry", /\blocus|\bcentre|\bcenter of|\bparabola|\bhyperbola|\bellipse|\bcoordinate/i],
  ["sequences", /\bsequence|\bseries|\barithmetic progression|\bgeometric progression|\bAP\b|\bGP\b/i],
  ["calculus", /\blimit|\\lim\b|\bcontinuity|\bdifferenti/i],
  ["functions", /\bfunction|\bdomain|\brange|\binverse function|\bcomposition of/i],
  ["vectors_3d", /\bvector|\b3d|\bthree[\s-]dimensional|\bcross product|\bdot product/i],
];

const DEGREE_WORDS: [number, RegExp][] = [
  [1, /\blinear\b/i],
  [2, /\bquadratic\b/i],
  [3, /\bcubic\b/i],
  [4, /\bquartic|biquadratic\b/i],
];

function combinedText(parts: string[]): string {
  return parts.filter(Boolean).join("\n");
}

function extractMatrixOrders(text: string): number[] {
  const orders = new Set<number>();
  for (const match of text.matchAll(MATRIX_DIM_RE)) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    if (Number.isFinite(a) && a > 0 && a <= 12) orders.add(a);
    if (Number.isFinite(b) && b > 0 && b <= 12) orders.add(b);
  }
  return [...orders].sort((x, y) => x - y);
}

function extractPolynomialDegree(text: string): number | null {
  let max = 0;
  for (const match of text.matchAll(/\^(\d{1,2})/g)) {
    const d = Number(match[1]);
    if (d > max) max = d;
  }
  for (const [deg, re] of DEGREE_WORDS) {
    if (re.test(text)) max = Math.max(max, deg);
  }
  const degreeMatch = text.match(/\bdegree\s+(\d{1,2})\b/i);
  if (degreeMatch) max = Math.max(max, Number(degreeMatch[1]));
  return max > 0 ? max : null;
}

function extractVariableCount(text: string): number | null {
  const explicit = text.match(/\b(\d{1,2})\s+variables?\b/i);
  if (explicit) return Number(explicit[1]);

  const unknowns = text.match(/\bunknowns?\b[^.]{0,40}\b(\d{1,2})\b/i);
  if (unknowns) return Number(unknowns[1]);

  return null;
}

function extractTopics(text: string): string[] {
  return TOPIC_PATTERNS.filter(([, re]) => re.test(text)).map(([topic]) => topic);
}

export function extractStructuralProfile(opts: {
  body: string;
  solutionSteps?: string[];
  options?: { text: string }[];
  concepts?: string[];
}): StructuralProfile {
  const optionText = (opts.options ?? []).map((o) => o.text);
  const conceptText = (opts.concepts ?? []).join(" ");
  const text = combinedText([opts.body, ...optionText, conceptText, ...(opts.solutionSteps ?? [])]);

  const matrixOrders = extractMatrixOrders(text);
  const maxMatrixOrder = matrixOrders.length ? Math.max(...matrixOrders) : null;

  return {
    matrixOrders,
    maxMatrixOrder,
    polynomialDegree: extractPolynomialDegree(text),
    variableCount: extractVariableCount(text),
    topics: extractTopics(text),
    solutionStepCount: opts.solutionSteps?.length ?? 0,
    isCountingProblem: /\b(how many|number of|count (the|all)?|in how many ways)\b/i.test(text),
    isProofProblem: /\b(prove|show that|justify)\b/i.test(text),
    hasFiniteDomain: !/\binfinite\b|\bfor all\s+\$?\\mathbb\{[NRZ]\}/i.test(text),
  };
}

export function summarizeProfile(profile: StructuralProfile): StructuralProfileSummary {
  return {
    maxMatrixOrder: profile.maxMatrixOrder,
    polynomialDegree: profile.polynomialDegree,
    topics: profile.topics,
    solutionStepCount: profile.solutionStepCount,
    isCountingProblem: profile.isCountingProblem,
  };
}
