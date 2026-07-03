export {
  NARRATIVE_LIBRARY,
  NARRATIVE_FORBIDDEN_PATTERNS,
  coreNarrativeRulesBlock,
  narrativeTopicBlock,
  resolveNarrativeTopic,
  type NarrativeTopicId,
} from "@/lib/math/narrative/library";
export { isNarrativeEligible, type NarrativeEligibility } from "@/lib/math/narrative/eligibility";
export {
  auditNarrativeQuality,
  formatNarrativeFeedback,
  isNarrativeModeActive,
  runDeterministicNarrativeChecks,
  NARRATIVE_MIN_NQS,
} from "@/lib/math/narrative/validate-narrative";
export { buildNarrativeInstructionBlocks } from "@/lib/math/narrative/build-blocks";
