import type { ReasoningGraph, ReasoningNodeTag } from "@/lib/physics/rgd/types";

const NODE_PATTERNS: [ReasoningNodeTag, RegExp][] = [
  ["potential", /\bpotential\s+energy\b|U\s*\(|U\(|\\frac\{k.*r/i],
  ["gradient", /gradient|dU\/dr|-\s*dU\/dr|derivative of.*potential/i],
  ["force", /\bforce\b|F\s*=|magnitud.*force/i],
  ["centripetal", /centripetal|v\^2\s*\/\s*r|mv\^2\/r|kR\s*=/i],
  ["circular_motion", /circular\s+orbit|circular\s+motion|radius\s+R/i],
  ["velocity", /\bvelocity\b|\bspeed\b|find\s+v\b|compute\s+v\b/i],
  ["angular_momentum", /angular\s+momentum|\bL\s*=|magnitude.*L\b/i],
  ["energy", /\benergy\b|kinetic\s+energy|mechanical\s+energy/i],
  ["work_energy", /work[\s-]*energy|work\s+done|W\s*=/i],
  ["effective_potential", /effective\s+potential|U_\{eff\}|U_eff/i],
  ["oscillation", /oscillat|small\s+displacement|perturb/i],
  ["period", /\bperiod\b|\btime\s+period\b|\bT\s*=/i],
  ["frequency", /frequency|angular\s+frequency|\bomega\b|\\omega/i],
  ["stability", /stabil|unstable|equilibrium\s+point/i],
  ["equilibrium", /equilibrium|balance\s+point/i],
  ["friction", /friction|coefficient.*mu|μ|rough/i],
  ["normal_force", /normal\s+force|\bN\s*=|reaction\s+force/i],
  ["incline", /incline|inclined\s+plane|angle\s+of\s+inclination/i],
  ["acceleration", /acceleration|\ba\s*=|deceleration/i],
  ["torque", /torque|\btau\b|\\tau/i],
  ["constraint", /constraint|inextensible|rolling\s+without|hinge/i],
  ["escape", /escape\s+speed|escape\s+velocity|unbind/i],
  ["ratio", /\bratio\b|compare.*ratio/i],
  ["comparison", /which\s+is\s+larger|which\s+of\s+the\s+following|compare/i],
];

const TARGET_PATTERNS: [string, RegExp][] = [
  ["angular_momentum", /angular\s+momentum|\bL\b/],
  ["velocity", /speed|velocity|\bv\b/],
  ["period", /period|\bT\b/],
  ["frequency", /frequency|angular\s+frequency|\bomega\b/],
  ["stability", /stabil|stable\s+orbit/],
  ["force", /magnitude\s+of\s+(the\s+)?force|find\s+.*force/i],
  ["acceleration", /acceleration/],
  ["ratio", /ratio/],
  ["escape", /escape/],
  ["work", /work\s+done|work/],
  ["comparison", /which\s+(of\s+the\s+following|one|statement)/i],
];

function tagsInText(text: string): ReasoningNodeTag[] {
  const found: ReasoningNodeTag[] = [];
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
  const last = steps[steps.length - 1] ?? body;
  const lastTags = tagsInText(last);
  return lastTags[lastTags.length - 1] ?? "answer";
}

function uniqueOrder(tags: ReasoningNodeTag[]): ReasoningNodeTag[] {
  const seen = new Set<ReasoningNodeTag>();
  const order: ReasoningNodeTag[] = [];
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
  const allTags: ReasoningNodeTag[] = [];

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
  if (/satellite|planet|orbit/.test(lower)) return "satellite_orbit";
  if (/bead|wire|track/.test(lower)) return "bead_on_wire";
  if (/incline|plane/.test(lower)) return "incline_plane";
  if (/pendulum/.test(lower)) return "pendulum";
  if (/spring/.test(lower)) return "spring_system";
  if (/charged|electric|field/.test(lower)) return "charged_particle";
  return undefined;
}

export function enrichGraphWorld(graph: ReasoningGraph, body: string): ReasoningGraph {
  return { ...graph, world_hint: detectWorldHint(body) };
}
