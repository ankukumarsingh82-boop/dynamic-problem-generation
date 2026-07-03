import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";
import type {
  PhysicsConsistencyAudit,
  PhysicsConsistencyChecklist,
  PhysicsFatalViolation,
} from "@/physics/types";

const AUDITOR_SYSTEM = `You are a rigorous physics consistency auditor for JEE/INPhO/undergraduate problems.
Your ONLY job is to detect physical impossibilities, contradictory assumptions, missing forces/interactions, invalid geometry, and unsolvable setups.
You do NOT grade pedagogy style; you reject any question that cannot be solved as stated without adding hidden assumptions.

Apply these universal checks:
1. Constraint consistency (rolling↔friction, smooth↔friction torque, inextensible strings, rigid bodies, idealizations).
2. Force/interaction availability for every claimed motion or equilibrium.
3. Mutual compatibility of ALL assumptions.
4. Geometry and degrees of freedom feasibility.
5. Dynamics/conservation laws satisfiable; variables defined with correct dimensions.
6. Domain-specific checks when relevant (SHM, thermo, EM, modern physics).
7. Language clarity — no ambiguous "displaced by θ" without reference frame/object.
8. Independent conceptual solve — if you cannot derive a unique physically valid solution, REJECT.

INVALID COMBINATIONS (always reject if present):
- Smooth/frictionless surface + rolling without slipping / pure rolling
- Frictionless hinge + torque transmitted through that hinge
- Massless object + significant inertia effects from that object
- Incompressible fluid + volume change of that fluid element
- Rigid body + changing internal distances

Output ONLY valid JSON:
{
  "pass": boolean,
  "fatal_violations": [{"code": string, "claim": string, "reason": string, "fix_hint": string}],
  "warnings": [{"code": string, "message": string}],
  "checklist": {
    "internally_consistent": boolean,
    "constraints_realizable": boolean,
    "forces_available": boolean,
    "geometry_valid": boolean,
    "wording_clear": boolean,
    "solvable_without_extra_assumptions": boolean,
    "appropriate_difficulty": boolean,
    "pedagogically_sound": boolean
  },
  "independent_solve_sketch": string
}
pass must be true ONLY if ALL checklist fields are true AND fatal_violations is empty.`;

type ForbiddenPair = {
  code: string;
  nameA: string;
  nameB: string;
  patternA: RegExp;
  patternB: RegExp;
  reason: string;
  fix_hint: string;
};

const FORBIDDEN_PAIRS: ForbiddenPair[] = [
  {
    code: "SMOOTH_SURFACE_PURE_ROLLING",
    nameA: "smooth/frictionless contact",
    nameB: "rolling without slipping",
    patternA: /\b(smooth|frictionless|no\s+friction|μ\s*=\s*0|mu\s*=\s*0|coefficient\s+of\s+friction\s*[=:]\s*0)\b/i,
    patternB:
      /\b(rolls?\s+without\s+slipping|rolling\s+without\s+slipping|pure\s+rolling|rolls?\s+purely|no\s+slipping|without\s+slipping)\b/i,
    reason:
      "Pure rolling without slipping requires static friction at the contact point; a smooth or frictionless surface cannot provide the tangential friction needed.",
    fix_hint:
      "Make the surface rough with μ or μ_s stated, or change to sliding without rolling, or describe frictionless sliding/spinning instead of pure rolling.",
  },
  {
    code: "FRICTIONLESS_HINGE_TORQUE",
    nameA: "frictionless hinge/pivot",
    nameB: "torque through hinge",
    patternA: /\b(frictionless\s+(hinge|pivot|joint)|ideal\s+(hinge|pivot)|smooth\s+(hinge|pivot))\b/i,
    patternB: /\b(torque\s+(at|about|through)\s+(the\s+)?(hinge|pivot)|transmitted\s+torque)\b/i,
    reason: "A frictionless hinge cannot transmit a torque about the hinge axis.",
    fix_hint: "Use a rough hinge, an off-axis force couple, or remove the claim of hinge torque transmission.",
  },
  {
    code: "MASSLESS_INERTIA",
    nameA: "massless object",
    nameB: "inertia of that object",
    patternA: /\b(massless\s+(pulley|string|rod|beam|plate)|ideal\s+massless)\b/i,
    patternB: /\b(inertia\s+of\s+(the\s+)?(pulley|string|rod|beam|plate)|moment\s+of\s+inertia\s+of\s+(the\s+)?massless)\b/i,
    reason: "A massless idealization cannot have significant rotational or translational inertia effects.",
    fix_hint: "Assign a small but nonzero mass, or remove inertia effects attributed to the massless object.",
  },
  {
    code: "INCOMPRESSIBLE_VOLUME_CHANGE",
    nameA: "incompressible fluid",
    nameB: "volume change",
    patternA: /\bincompressible\s+(fluid|liquid)\b/i,
    patternB: /\b(volume\s+(increases|decreases|changes|expands|contracts)|compressible\s+change)\b/i,
    reason: "An incompressible fluid element cannot undergo volume change.",
    fix_hint: "Use a compressible fluid or remove the volume-change claim.",
  },
];

function fullQuestionText(draft: GeneratedQuestionDraft): string {
  const parts = [draft.body];
  if (draft.options?.length) {
    parts.push(...draft.options.map((o) => `${o.key}) ${o.text}`));
  }
  parts.push(...draft.solution_steps, draft.answer);
  return parts.join("\n");
}

export function runDeterministicPhysicsChecks(
  draft: GeneratedQuestionDraft
): PhysicsFatalViolation[] {
  const text = fullQuestionText(draft);
  const violations: PhysicsFatalViolation[] = [];

  for (const pair of FORBIDDEN_PAIRS) {
    if (pair.patternA.test(text) && pair.patternB.test(text)) {
      violations.push({
        code: pair.code,
        claim: `${pair.nameA} + ${pair.nameB}`,
        reason: pair.reason,
        fix_hint: pair.fix_hint,
      });
    }
  }

  return violations;
}

function defaultChecklist(pass: boolean): PhysicsConsistencyChecklist {
  return {
    internally_consistent: pass,
    constraints_realizable: pass,
    forces_available: pass,
    geometry_valid: pass,
    wording_clear: pass,
    solvable_without_extra_assumptions: pass,
    appropriate_difficulty: pass,
    pedagogically_sound: pass,
  };
}

function mergeAudits(
  deterministic: PhysicsFatalViolation[],
  llm: PhysicsConsistencyAudit | null
): PhysicsConsistencyAudit {
  const fatal = [...deterministic];
  if (llm?.fatal_violations?.length) {
    for (const v of llm.fatal_violations) {
      if (!fatal.some((f) => f.code === v.code)) fatal.push(v);
    }
  }

  const checklist = llm?.checklist ?? defaultChecklist(fatal.length === 0);
  const allChecklistPass = Object.values(checklist).every(Boolean);

  return {
    pass: fatal.length === 0 && allChecklistPass && (llm?.pass ?? fatal.length === 0),
    fatal_violations: fatal,
    warnings: llm?.warnings ?? [],
    checklist,
    independent_solve_sketch: llm?.independent_solve_sketch ?? "",
  };
}

export async function auditPhysicsConsistencyLLM(opts: {
  draft: GeneratedQuestionDraft;
  problemRequest: ProblemRequest;
  examTier: string;
}): Promise<PhysicsConsistencyAudit | null> {
  const { draft, problemRequest, examTier } = opts;
  const optionsBlock = draft.options?.length
    ? `Options:\n${draft.options.map((o) => `  ${o.key}) ${o.text}`).join("\n")}\n`
    : "";

  const user = `TARGET AUDIENCE: ${examTier} physics (${draft.difficulty})

PROBLEM REQUEST (intent):
${problemRequest.instruction}

GENERATED QUESTION:
Q: ${draft.body}
Type: ${draft.question_type}
${optionsBlock}
Stated solution (R1 — may be wrong, do not trust blindly):
Steps:
${draft.solution_steps.join("\n")}
Answer: ${draft.answer}

Audit the QUESTION SETUP for physical consistency independent of whether R1's algebra looks plausible.`;

  try {
    const raw = await chatCompletion({
      system: AUDITOR_SYSTEM,
      user,
      temperature: 0,
      maxTokens: 1200,
    });
    const parsed = JSON.parse(stripJsonFences(raw)) as PhysicsConsistencyAudit;
    return {
      pass: Boolean(parsed.pass),
      fatal_violations: Array.isArray(parsed.fatal_violations) ? parsed.fatal_violations : [],
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
      checklist: { ...defaultChecklist(false), ...parsed.checklist },
      independent_solve_sketch: parsed.independent_solve_sketch ?? "",
    };
  } catch {
    return null;
  }
}

export async function auditPhysicsConsistency(opts: {
  draft: GeneratedQuestionDraft;
  problemRequest: ProblemRequest;
  examTier: string;
  skipLlm?: boolean;
}): Promise<PhysicsConsistencyAudit> {
  const deterministic = runDeterministicPhysicsChecks(opts.draft);
  if (deterministic.length > 0) {
    return mergeAudits(deterministic, null);
  }
  if (opts.skipLlm) {
    return mergeAudits([], { pass: true, fatal_violations: [], warnings: [], checklist: defaultChecklist(true), independent_solve_sketch: "" });
  }
  const llm = await auditPhysicsConsistencyLLM(opts);
  return mergeAudits(deterministic, llm);
}

export function formatConsistencyFeedback(audit: PhysicsConsistencyAudit): string {
  const lines = [
    "PHYSICS CONSISTENCY GATE FAILED — fix ALL violations before resubmitting:",
  ];
  for (const v of audit.fatal_violations) {
    lines.push(`- [${v.code}] ${v.claim}: ${v.reason} FIX: ${v.fix_hint}`);
  }
  const failedChecks = Object.entries(audit.checklist)
    .filter(([, ok]) => !ok)
    .map(([k]) => k);
  if (failedChecks.length) {
    lines.push(`Checklist failures: ${failedChecks.join(", ")}`);
  }
  if (audit.independent_solve_sketch) {
    lines.push(`Solve sketch note: ${audit.independent_solve_sketch.slice(0, 500)}`);
  }
  return lines.join("\n");
}
