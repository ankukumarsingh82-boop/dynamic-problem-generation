import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";
import { NARRATIVE_FORBIDDEN_PATTERNS } from "@/lib/math/narrative/library";
import type { NarrativeValidationSummary } from "@/math/types";

export const NARRATIVE_MIN_NQS = 4;

const NARRATIVE_AUDITOR_SYSTEM = `You are a JEE/Olympiad narrative quality auditor for mathematics word problems.
Evaluate whether the problem embeds mathematics inside a meaningful scenario (not a decorative wrapper).

Score Narrative Quality (NQS) 0–5:
5 = natural, useful, motivates math, variables from story, no fluff
3 = acceptable but generic
1 = artificial, decorative, irrelevant

Checklist (all must be true for pass):
- variables_from_story: variables are introduced by the scenario, not bolted on
- story_explains_relationship: the story explains WHY the mathematical condition exists
- no_extra_assumptions: story adds no hidden assumptions beyond the math
- strip_story_preserves_math: removing prose leaves the same mathematical task
- preserves_syllabus: no new topics or harder theory vs reference

Output ONLY valid JSON:
{
  "nqs": number,
  "pass": boolean,
  "variables_from_story": boolean,
  "story_explains_relationship": boolean,
  "no_extra_assumptions": boolean,
  "strip_story_preserves_math": boolean,
  "preserves_syllabus": boolean,
  "stripped_core": "math-only stem without story padding",
  "violations": [{"code": string, "message": string}]
}
pass must be true ONLY if nqs >= 4 AND all checklist booleans are true AND violations is empty.`;

function countSentencesBeforeMath(body: string): number {
  const mathStart = body.search(/\$|\\[a-zA-Z]|\\begin\{|\\frac|z_?\d|x_?\d|\bdet\b|\bfind\b|\bcalculate\b|\bdetermine\b/i);
  const prose = mathStart > 0 ? body.slice(0, mathStart) : body;
  return prose.split(/[.!?]+/).filter((s) => s.trim().length > 8).length;
}

export function runDeterministicNarrativeChecks(body: string): string[] {
  const violations: string[] = [];

  for (const re of NARRATIVE_FORBIDDEN_PATTERNS) {
    if (re.test(body)) {
      violations.push(`Decorative or cliché narrative pattern: ${re.source}`);
    }
  }

  const trimmed = body.trim();
  if (/^Let\s+/i.test(trimmed)) {
    const proseBeforeMath = trimmed.split(/\$|\\begin\{|\\frac/)[0] ?? trimmed;
    const scenarioWords =
      /\b(tower|drone|factory|survey|population|sensor|network|quality|inspection|beacon|gps|communication|park|road|voltage|particle|warehouse|cable|defective|sample|growth|investment|receiver|transmit|navigation|manufacturing)\b/i;
    const sentences = proseBeforeMath.split(/[.!?]+/).filter((s) => s.trim().length > 8);
    if (sentences.length <= 1 && !scenarioWords.test(proseBeforeMath)) {
      violations.push(
        "Problem opens with bare 'Let x = …' without scenario introducing the variables."
      );
    }
  }

  const sentenceCount = countSentencesBeforeMath(body);
  if (sentenceCount > 6) {
    violations.push(
      `Too much narrative padding (${sentenceCount} sentences before the math ask; max 5).`
    );
  }

  return violations;
}

export function isNarrativeModeActive(problemRequest: ProblemRequest): boolean {
  const td = problemRequest.teacher_directive;
  return td?.preset === "narrative" || td?.surface_style === "narrative";
}

async function auditNarrativeLLM(opts: {
  draft: GeneratedQuestionDraft;
  referenceBody?: string;
}): Promise<NarrativeValidationSummary | null> {
  const user = `${opts.referenceBody ? `REFERENCE EXEMPLAR (same math, may be non-narrative):\n${opts.referenceBody.slice(0, 2500)}\n\n` : ""}GENERATED PROBLEM:\n${opts.draft.body}`;

  try {
    const raw = await chatCompletion({
      system: NARRATIVE_AUDITOR_SYSTEM,
      user,
      temperature: 0,
      maxTokens: 900,
    });
    const parsed = JSON.parse(stripJsonFences(raw)) as {
      nqs?: number;
      pass?: boolean;
      stripped_core?: string;
      violations?: { code: string; message: string }[];
    };

    const nqs = typeof parsed.nqs === "number" ? Math.min(5, Math.max(0, parsed.nqs)) : 0;
    const violations = (parsed.violations ?? []).map((v) => v.message || v.code);

    return {
      nqs,
      pass: Boolean(parsed.pass) && nqs >= NARRATIVE_MIN_NQS && violations.length === 0,
      stripped_core: parsed.stripped_core ?? "",
      violations,
    };
  } catch {
    return null;
  }
}

export async function auditNarrativeQuality(opts: {
  draft: GeneratedQuestionDraft;
  referenceBody?: string;
  skipLlm?: boolean;
}): Promise<NarrativeValidationSummary> {
  const deterministic = runDeterministicNarrativeChecks(opts.draft.body);
  if (deterministic.length > 0) {
    return {
      nqs: 1,
      pass: false,
      violations: deterministic,
    };
  }

  if (opts.skipLlm) {
    return { nqs: 4, pass: true, violations: [] };
  }

  const llm = await auditNarrativeLLM(opts);
  if (!llm) {
    return { nqs: 3, pass: false, violations: ["Narrative auditor unavailable — manual review suggested."] };
  }

  return llm;
}

export function formatNarrativeFeedback(audit: NarrativeValidationSummary): string {
  const lines = [
    "NARRATIVE QUALITY GATE FAILED — embed math in the scenario (NQS must be ≥ 4):",
  ];
  if (audit.violations?.length) {
    for (const v of audit.violations) lines.push(`- ${v}`);
  }
  if (audit.nqs < NARRATIVE_MIN_NQS) {
    lines.push(`- NQS ${audit.nqs}/5 is below minimum ${NARRATIVE_MIN_NQS}.`);
  }
  if (audit.stripped_core) {
    lines.push(`Target math core after stripping story: ${audit.stripped_core.slice(0, 400)}`);
  }
  lines.push(
    "Rewrite so variables arise from the story, the scenario explains the mathematical condition, and removing the story recovers the same problem."
  );
  return lines.join("\n");
}
