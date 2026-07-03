import type { MathReasoningNodeTag, ReasoningGraph } from "@/lib/math/rgd/types";

const NODE_PATTERNS: [MathReasoningNodeTag, RegExp][] = [
  ["definition", /\bdefinition\b|defined as|let\s+\$?[a-z]/i],
  ["theorem", /\btheorem\b|\blemma\b|\bproperty\b|\bidentity\b/i],
  ["algebra", /\bsimplify\b|\bexpand\b|\bfactor\b|algebraic/i],
  ["factorization", /factori[sz]e|factor\s+completely|product\s+of/i],
  ["substitution", /substitut|let\s+u\s*=|change\s+of\s+variable/i],
  ["completing_square", /complet(e|ing)\s+the\s+square/i],
  ["derivative", /derivativ|d\/dx|d\s*\/\s*dx|\\frac\{d/i],
  ["integral", /integrat|\\int\b|antiderivative/i],
  ["limit", /\blimit\b|as\s+\$?x\s*\\to|approaches/i],
  ["critical_points", /critical\s+point|stationary\s+point|f'\s*=\s*0/i],
  ["second_derivative_test", /second\s+deriv|f''|concav/i],
  ["sign_chart", /sign\s+chart|sign\s+of\s+f'|interval\s+test/i],
  ["am_gm", /AM[\s-]*GM|arithmetic[\s-]*geometric|Jensen/i],
  ["inequality", /inequalit|less\s+than|greater\s+than|at\s+most|at\s+least/i],
  ["induction", /induction|base\s+case|inductive\s+step/i],
  ["coordinate_geometry", /coordinate|slope|midpoint|distance\s+formula|equation\s+of\s+line/i],
  ["similarity", /similar\s+tri|proportion|scale\s+factor/i],
  ["congruence", /congruent|SSS|SAS|ASA|RHS/i],
  ["modular_arithmetic", /modulo|\\bmod\\b|remainder\s+when\s+divided/i],
  ["divisibility", /divisib|multiple\s+of|factor\s+of/i],
  ["prime_factorization", /prime\s+factor|fundamental\s+theorem/i],
  ["sequence", /sequence|nth\s+term|arithmetic\s+progression|AP\b/i],
  ["series", /series|sum\s+of|geometric\s+progression|GP\b/i],
  ["recurrence", /recurrence|recursive|relation\s+between\s+terms/i],
  ["proof", /\bprove\b|show\s+that|justify/i],
  ["contradiction", /contradiction|assume\s+the\s+contrary/i],
  ["graph_sketch", /sketch|graph\s+of|plot/i],
  ["comparison", /which\s+is\s+larger|compare|which\s+of\s+the\s+following/i],
  ["ratio", /\bratio\b|proportion/i],
];

const TARGET_PATTERNS: [string, RegExp][] = [
  ["maximum", /maximum|maximize|largest|greatest/i],
  ["minimum", /minimum|minimize|smallest|least/i],
  ["roots", /root|zero|solution|solve\s+for/i],
  ["range", /\brange\b|set\s+of\s+values/i],
  ["period", /period|\bT\b/i],
  ["area", /area|surface\s+area/i],
  ["volume", /volume/i],
  ["proof", /prove|show\s+that/i],
  ["comparison", /which\s+(of\s+the\s+following|one|statement)/i],
  ["ratio", /ratio|proportion/i],
  ["count", /how\s+many|number\s+of\s+ways|count/i],
  ["expression", /simplify|evaluate|find\s+the\s+value/i],
];

function tagsInText(text: string): MathReasoningNodeTag[] {
  const found: MathReasoningNodeTag[] = [];
  for (const [tag, re] of NODE_PATTERNS) {
    if (re.test(text)) found.push(tag);
  }
  return found.length ? found : ["other"];
}

function inferTarget(body: string, steps: string[]): string {
  const combined = `${body}\n${steps.join("\n")}`;
  for (const [target, re] of TARGET_PATTERNS) {
    if (re.test(combined)) return target;
  }
  const lastTags = tagsInText(steps[steps.length - 1] ?? body);
  return lastTags[lastTags.length - 1] ?? "answer";
}

function uniqueOrder(tags: MathReasoningNodeTag[]): MathReasoningNodeTag[] {
  const seen = new Set<MathReasoningNodeTag>();
  const order: MathReasoningNodeTag[] = [];
  for (const t of tags) {
    if (t === "other") continue;
    if (!seen.has(t)) {
      seen.add(t);
      order.push(t);
    }
  }
  return order.length ? order : ["other"];
}

export function extractReasoningGraphHeuristic(opts: {
  body: string;
  solution_steps: string[];
  concepts?: string[];
}): ReasoningGraph {
  const { body, solution_steps, concepts = [] } = opts;
  const allTags: MathReasoningNodeTag[] = [];

  for (const step of solution_steps) {
    allTags.push(...tagsInText(step));
  }
  if (!solution_steps.length) {
    allTags.push(...tagsInText(body));
  }

  const node_order = uniqueOrder(allTags);
  const nodes = [...new Set([...node_order, ...uniqueOrder(tagsInText(body))])];
  const target = inferTarget(body, solution_steps);

  return {
    nodes,
    node_order,
    target,
    concepts: concepts.filter(Boolean).slice(0, 6),
  };
}

export function detectWorldHint(body: string): string | undefined {
  const lower = body.toLowerCase();
  if (/triangle|quadrilateral|circle|angle|perpendicular|parallel/.test(lower)) {
    return "geometry";
  }
  if (/polynomial|quadratic|factor|equation/.test(lower)) return "algebra";
  if (/derivative|integral|function|curve|extrema/.test(lower)) return "calculus";
  if (/divisib|prime|remainder|modulo|gcd|lcm/.test(lower)) return "number_theory";
  if (/sequence|series|pattern|term/.test(lower)) return "sequences";
  if (/probability|mean|median|data/.test(lower)) return "statistics";
  return undefined;
}

export function enrichGraphWorld(graph: ReasoningGraph, body: string): ReasoningGraph {
  return { ...graph, world_hint: detectWorldHint(body) };
}
