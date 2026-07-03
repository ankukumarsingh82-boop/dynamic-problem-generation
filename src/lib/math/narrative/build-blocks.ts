import { extractStructuralProfile } from "@/lib/math/pedagogy/extract-profile";
import type { MathTeacherDirective } from "@/lib/math/directive/types";
import {
  coreNarrativeRulesBlock,
  narrativeTopicBlock,
  resolveNarrativeTopic,
} from "@/lib/math/narrative/library";
import { isNarrativeEligible } from "@/lib/math/narrative/eligibility";

function narrativeRequested(directive?: MathTeacherDirective | null): boolean {
  if (!directive) return false;
  return directive.preset === "narrative" || directive.surfaceStyle === "narrative";
}

/** Build narrative instruction blocks for the problem request (reference-aware). */
export function buildNarrativeInstructionBlocks(opts: {
  directive?: MathTeacherDirective | null;
  referenceBody?: string;
  referenceConcepts?: string[];
  knowledgePoints?: string[];
}): string[] {
  if (!narrativeRequested(opts.directive)) return [];

  const body = opts.referenceBody ?? "";
  const profile = extractStructuralProfile({
    body,
    concepts: opts.referenceConcepts,
  });

  const eligibility = isNarrativeEligible(profile, body);
  if (!eligibility.eligible) {
    return [
      `NARRATIVE SKIPPED (${eligibility.reason ?? "ineligible topic"}): Use a compact direct mathematical statement instead of a story.`,
    ];
  }

  const topicId = resolveNarrativeTopic({
    body,
    concepts: opts.referenceConcepts,
    knowledgePoints: opts.knowledgePoints,
    structuralTopics: profile.topics,
  });

  return [coreNarrativeRulesBlock(), narrativeTopicBlock(topicId)];
}
