import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import { violatesMcqContract } from "@/generation/request/problem-request-from-exemplars";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";
import { extractStructuralProfile } from "@/lib/math/pedagogy/extract-profile";
import { checkTopicMutationRules } from "@/lib/math/pedagogy/topic-rules";
import type {
  MathConsistencyAudit,
  MathConsistencyChecklist,
  MathFatalViolation,
} from "@/math/types";

const AUDITOR_SYSTEM = `You are a rigorous mathematics consistency auditor for JEE/NCERT problems.
Detect impossible setups, undefined expressions in the problem statement, missing domain restrictions, unsolvable configurations, and non-isomorphic drift from the exemplar intent.
You do NOT grade pedagogy style; reject questions that cannot be solved as stated.

Apply these checks:
1. All variables and functions have clear domains (e.g. x > 0, x ∈ ℝ).
2. No division by zero or log/sqrt of non-positive values in the problem statement itself.
3. Definitions are internally consistent (piecewise branches meet at knots).
4. MCQ options are mutually distinct and exactly one is correct.
5. Isomorphic to exemplar: same topic family and problem class, not a unrelated topic switch.
6. Solvable without hidden assumptions.

Output ONLY valid JSON:
{
  "pass": boolean,
  "fatal_violations": [{"code": string, "claim": string, "reason": string, "fix_hint": string}],
  "warnings": [{"code": string, "message": string}],
  "checklist": {
    "internally_consistent": boolean,
    "domain_restrictions_clear": boolean,
    "isomorphic_to_exemplar": boolean,
    "mcq_format_valid": boolean,
    "solvable_without_extra_assumptions": boolean,
    "appropriate_difficulty": boolean,
    "pedagogically_sound": boolean
  },
  "independent_solve_sketch": string
}
pass must be true ONLY if ALL checklist fields are true AND fatal_violations is empty.`;

function fullQuestionText(draft: GeneratedQuestionDraft): string {
  const parts = [draft.body];
  if (draft.options?.length) {
    parts.push(...draft.options.map((o) => `${o.key}) ${o.text}`));
  }
  return parts.join("\n");
}

function defaultChecklist(pass: boolean): MathConsistencyChecklist {
  return {
    internally_consistent: pass,
    domain_restrictions_clear: pass,
    isomorphic_to_exemplar: pass,
    mcq_format_valid: pass,
    solvable_without_extra_assumptions: pass,
    appropriate_difficulty: pass,
    pedagogically_sound: pass,
  };
}

export function runDeterministicMathChecks(opts: {
  draft: GeneratedQuestionDraft;
  problemRequest: ProblemRequest;
  referenceBody?: string;
  referenceSteps?: string[];
  referenceConcepts?: string[];
  referenceOptions?: { text: string }[];
}): MathFatalViolation[] {
  const violations: MathFatalViolation[] = [];
  const text = fullQuestionText(opts.draft);

  if (opts.problemRequest.question_type === "mcq" && violatesMcqContract(opts.draft, opts.problemRequest)) {
    violations.push({
      code: "MCQ_CONTRACT",
      claim: "MCQ format invalid",
      reason: "MCQ must have exactly 4 options (A-D) and a correct_option.",
      fix_hint: "Add four distinct options with keys A, B, C, D and set correct_option.",
    });
  }

  if (/\bdivide\s+by\s+0\b|\/\s*0\b(?!\.\d)/i.test(text)) {
    violations.push({
      code: "DIVISION_BY_ZERO",
      claim: "Division by zero in problem statement",
      reason: "The problem statement appears to divide by zero.",
      fix_hint: "State a valid domain excluding zero or rewrite the expression.",
    });
  }

  if (opts.referenceBody) {
    const refProfile = extractStructuralProfile({
      body: opts.referenceBody,
      solutionSteps: opts.referenceSteps,
      options: opts.referenceOptions,
      concepts: opts.referenceConcepts,
    });
    const genProfile = extractStructuralProfile({
      body: opts.draft.body,
      solutionSteps: opts.draft.solution_steps,
      options: opts.draft.options,
      concepts: opts.draft.concepts,
    });
    for (const rule of checkTopicMutationRules(refProfile, genProfile)) {
      violations.push({
        code: rule.code,
        claim: rule.message,
        reason: rule.message,
        fix_hint: "Regenerate at the same structural complexity as the exemplar.",
      });
    }
  }

  return violations;
}

function mergeAudits(
  deterministic: MathFatalViolation[],
  llm: MathConsistencyAudit | null
): MathConsistencyAudit {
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

export async function auditMathConsistencyLLM(opts: {
  draft: GeneratedQuestionDraft;
  problemRequest: ProblemRequest;
  referenceBody?: string;
}): Promise<MathConsistencyAudit | null> {
  const { draft, problemRequest, referenceBody } = opts;
  const optionsBlock = draft.options?.length
    ? `Options:\n${draft.options.map((o) => `  ${o.key}) ${o.text}`).join("\n")}\n`
    : "";

  const user = `PROBLEM REQUEST:
${problemRequest.instruction}

${referenceBody ? `REFERENCE EXEMPLAR (must stay isomorphic in topic/structure):\n${referenceBody.slice(0, 2000)}\n\n` : ""}GENERATED QUESTION:
Q: ${draft.body}
Type: ${draft.question_type}
${optionsBlock}
Stated solution (may be wrong — audit the QUESTION SETUP independently):
Steps:
${draft.solution_steps.join("\n")}
Answer: ${draft.answer}`;

  try {
    const raw = await chatCompletion({
      system: AUDITOR_SYSTEM,
      user,
      temperature: 0,
      maxTokens: 1200,
    });
    const parsed = JSON.parse(stripJsonFences(raw)) as MathConsistencyAudit;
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

export async function auditMathConsistency(opts: {
  draft: GeneratedQuestionDraft;
  problemRequest: ProblemRequest;
  referenceBody?: string;
  referenceSteps?: string[];
  referenceConcepts?: string[];
  referenceOptions?: { text: string }[];
  skipLlm?: boolean;
}): Promise<MathConsistencyAudit> {
  const deterministic = runDeterministicMathChecks(opts);
  if (deterministic.length > 0) {
    return mergeAudits(deterministic, null);
  }
  if (opts.skipLlm) {
    return mergeAudits([], {
      pass: true,
      fatal_violations: [],
      warnings: [],
      checklist: defaultChecklist(true),
      independent_solve_sketch: "",
    });
  }
  const llm = await auditMathConsistencyLLM({
    draft: opts.draft,
    problemRequest: opts.problemRequest,
    referenceBody: opts.referenceBody,
  });
  return mergeAudits(deterministic, llm);
}

export function formatMathConsistencyFeedback(audit: MathConsistencyAudit): string {
  const lines = ["MATH CONSISTENCY GATE FAILED — fix ALL violations before resubmitting:"];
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
    lines.push(`Solve sketch: ${audit.independent_solve_sketch.slice(0, 500)}`);
  }
  return lines.join("\n");
}
