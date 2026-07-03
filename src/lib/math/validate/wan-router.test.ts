import { describe, expect, it, vi, beforeEach } from "vitest";
import type { GeneratedQuestionDraft, GenerationContext, ProblemRequest, QuestionPattern } from "@/generation/types";
import { validateAndRefineMathDraft } from "@/lib/math/validate/wan-router";

vi.mock("@/lib/math/validate/math-consistency", () => ({
  auditMathConsistency: vi.fn(async () => ({
    pass: true,
    fatal_violations: [],
    warnings: [],
    checklist: {
      internally_consistent: true,
      domain_restrictions_clear: true,
      isomorphic_to_exemplar: true,
      mcq_format_valid: true,
      solvable_without_extra_assumptions: true,
      appropriate_difficulty: true,
      pedagogically_sound: true,
    },
    independent_solve_sketch: "",
  })),
  formatMathConsistencyFeedback: vi.fn(() => "feedback"),
}));

vi.mock("@/generation/validate/self-play", () => ({
  selfPlayCheck: vi.fn(async () => ({ C: 1 as const, R2: null })),
}));

vi.mock("@/lib/math/validate/multi-agent", () => ({
  mathMultiAgentCheck: vi.fn(async () => ({ L: 1 as const, E: null })),
}));

vi.mock("@/generation/validate/mpg-scorer", () => ({
  scoreMpgDimensions: vi.fn(async () => ({
    AA: 4,
    KR: 4,
    DA: 4,
    TA: 4,
  })),
}));

vi.mock("@/lib/math/pedagogy", () => ({
  checkPedagogicalComplexity: vi.fn(() => ({
    pass: true,
    difficulty_drift: 0.2,
    violations: [],
  })),
}));

vi.mock("@/lib/math/narrative/validate-narrative", () => ({
  isNarrativeModeActive: vi.fn(() => false),
  auditNarrativeQuality: vi.fn(async () => ({ nqs: 5, pass: true, violations: [] })),
  formatNarrativeFeedback: vi.fn(() => "narrative feedback"),
}));

const ctx: GenerationContext = {
  documentId: "d",
  classLevel: "jee",
  subject: "mathematics",
  chapterNumber: 1,
  referenceQuestions: [],
  theoryBlocks: [],
  textbookChunks: [],
  linkedTheory: [],
};

const pattern: QuestionPattern = {
  structure: "compute",
  cognitiveMove: "calculate",
  variables: [],
  constraints: [],
  misconceptionTargets: [],
  requiresDiagram: false,
};

const problemRequest: ProblemRequest = {
  instruction: "test",
  knowledge_points: [],
  question_type: "problem_solving",
  difficulty: "medium",
  bloom_level: "apply",
  generation_mode: "ISOMORPHIC_VARIANT",
};

function makeDraft(): GeneratedQuestionDraft {
  return {
    body: "Find $2+2$.",
    question_type: "short_answer",
    answer: "4",
    solution_steps: ["Add"],
    hints: [],
    concepts: [],
    bloom_level: "apply",
    difficulty: "EASY",
    common_error_codes: [],
    validation: {
      self_play_consistent: null,
      multi_agent_pass: null,
      expert_feedback: null,
      shadow_solution_steps: null,
      mpg_scores: null,
    },
    generation_meta: {
      mode: "ISOMORPHIC_VARIANT",
      problem_request: problemRequest,
      referenceQuestionIds: [],
      theoryBlockIds: [],
      promptVersion: "test",
    },
  };
}

describe("validateAndRefineMathDraft", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("runs consistency then self-play then experts and accepts", async () => {
    const { auditMathConsistency } = await import("@/lib/math/validate/math-consistency");
    const { selfPlayCheck } = await import("@/generation/validate/self-play");
    const { mathMultiAgentCheck } = await import("@/lib/math/validate/multi-agent");

    const result = await validateAndRefineMathDraft({
      draft: makeDraft(),
      ctx,
      problemRequest,
      pattern,
      referenceBody: "Ref body",
    });

    expect(auditMathConsistency).toHaveBeenCalled();
    expect(selfPlayCheck).toHaveBeenCalled();
    expect(mathMultiAgentCheck).toHaveBeenCalled();
    expect(result.abandoned).toBe(false);
    expect(result.validation.route).toBe("ACCEPT");
  });
});
