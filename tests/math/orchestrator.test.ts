import { describe, expect, it, vi, beforeEach } from "vitest";
import type { TeacherGenerateForm } from "@/generation/types";

vi.mock("@/lib/kb/client", () => ({
  listQuestions: vi.fn(async () => []),
}));

vi.mock("@/lib/references/reference-pool", () => ({
  buildReferencePool: vi.fn(() => [
    {
      question_number: "1",
      page_number: 1,
      exercise: "e",
      body: "Ref question",
      question_id: "ref-1",
      concepts: ["geometry"],
    },
  ]),
}));

vi.mock("@/lib/math/generate/generator", () => ({
  generateMathQuestionDraft: vi.fn(async () => ({
    body: "Generated question body",
    question_type: "short_answer",
    answer: "5",
    solution_steps: ["Solve"],
    hints: [],
    concepts: [],
    bloom_level: "apply",
    difficulty: "MEDIUM",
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
      problem_request: {
        instruction: "test",
        knowledge_points: [],
        question_type: "short_answer",
        difficulty: "medium",
        bloom_level: "apply",
        generation_mode: "ISOMORPHIC_VARIANT",
      },
      referenceQuestionIds: ["ref-1"],
      theoryBlockIds: [],
      promptVersion: "test",
    },
  })),
}));

vi.mock("@/lib/math/validate/wan-router", () => ({
  validateAndRefineMathDraft: vi.fn(async ({ draft }: { draft: { body: string } }) => ({
    draft,
    abandoned: true,
    validation: {
      C: 0,
      L: 0,
      P: 0,
      E: "Validation failed",
      R2: null,
      route: "ABANDON" as const,
      mpg_scores: null,
      pedagogy: { pass: false, difficulty_drift: 2, violations: ["drift"] },
    },
  })),
}));

vi.mock("@/lib/db/generation-store", () => ({
  saveGenerationSession: vi.fn(async () => undefined),
}));

const form: TeacherGenerateForm = {
  documentId: "upload",
  chapterNumber: 1,
  difficulty: "HARD",
  questionType: "all",
  count: 1,
  uploadedReferences: [
    {
      id: "upload-ref-1",
      body: "Ref question",
      question_number: "1",
      source_file: "test.pdf",
    },
  ],
};

describe("generateMathFromTeacherForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delivers lastDraft when validation is abandoned", async () => {
    const { generateMathFromTeacherForm } = await import("@/lib/math/orchestrator");
    const result = await generateMathFromTeacherForm(form);

    expect(result.generated).toHaveLength(1);
    expect(result.generated[0].body).toBe("Generated question body");
    expect(result.failedCount).toBe(0);
  });
});
