import { describe, expect, it } from "vitest";
import type { GeneratedQuestionDraft, TeacherGenerateForm } from "@/generation/types";
import { mathDraftToMathQuestion, validationFromMathDraft } from "@/lib/math/convert";
import type { KbQuestionEnriched } from "@/generation/types";

const form: TeacherGenerateForm = {
  documentId: "doc",
  chapterNumber: 2,
  difficulty: "MEDIUM",
  questionType: "all",
  count: 1,
};

const ref: KbQuestionEnriched = {
  question_number: "5",
  page_number: 10,
  exercise: "3.1",
  body: "Reference question body",
  question_id: "ref-5",
  source_book: "NCERT",
};

const draft: GeneratedQuestionDraft = {
  body: "Generated body",
  question_type: "short_answer",
  answer: "\\boxed{7}",
  solution_steps: ["Step A"],
  hints: [],
  concepts: ["algebra"],
  bloom_level: "apply",
  difficulty: "MEDIUM",
  common_error_codes: [],
  validation: {
    self_play_consistent: true,
    multi_agent_pass: true,
    expert_feedback: null,
    shadow_solution_steps: null,
    mpg_scores: null,
  },
  generation_meta: {
    mode: "ISOMORPHIC_VARIANT",
    problem_request: {
      instruction: "test",
      knowledge_points: [],
        question_type: "problem_solving",
      difficulty: "medium",
      bloom_level: "apply",
      generation_mode: "ISOMORPHIC_VARIANT",
    },
    referenceQuestionIds: ["ref-5"],
    theoryBlockIds: [],
    promptVersion: "test",
  },
};

describe("math convert", () => {
  it("produces MathGeneratedQuestion with validation metadata", () => {
    const validation = validationFromMathDraft({
      draft,
      route: "ACCEPT",
      C: 1,
      L: 1,
      E: null,
      R2: null,
      novelty_score: 0.8,
      duplicate: false,
      P: 1,
    });

    const question = mathDraftToMathQuestion({
      draft,
      ref,
      form,
      validation,
      referenceText: ref.body,
      referenceAnswer: "",
    });

    expect(question.body).toBe("Generated body");
    expect(question.reference_id).toBe("ref-5");
    expect(question.reference_label).toBe("NCERT");
    expect(question.verification_passed).toBe(true);
    expect(question.validation.novelty_score).toBe(0.8);
  });
});
