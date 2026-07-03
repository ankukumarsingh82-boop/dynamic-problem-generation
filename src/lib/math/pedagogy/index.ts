export type {
  DifficultyDriftBreakdown,
  PedagogyGateConfig,
  PedagogyValidationResult,
  PedagogyValidationSummary,
  StructuralProfile,
  StructuralProfileSummary,
} from "@/lib/math/pedagogy/types";
export { extractStructuralProfile, summarizeProfile } from "@/lib/math/pedagogy/extract-profile";
export { computeDifficultyDrift } from "@/lib/math/pedagogy/difficulty-drift";
export { checkTopicMutationRules } from "@/lib/math/pedagogy/topic-rules";
export {
  buildPedagogyPromptBlock,
  buildPedagogyRefineFeedback,
} from "@/lib/math/pedagogy/prompt";
export {
  checkPedagogicalComplexity,
  sanitizePedagogyConfig,
} from "@/lib/math/pedagogy/validate";
