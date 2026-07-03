import { describe, expect, it } from "vitest";
import {
  fromGeneratedDraft,
  fromKbQuestion,
  fromPhysicsGenerated,
  fromStoredMathDraft,
  fromStoredPhysicsDraft,
  approvedDraftCartId,
  generatedQuestionCartId,
  kbQuestionCartId,
} from "@/lib/worksheet/normalize";
import type { GeneratedQuestionDraft } from "@/generation/types";

describe("normalize", () => {
  it("maps KB question to snapshot", () => {
    const snap = fromKbQuestion(
      {
        question_id: "abc-123",
        question_number: "7",
        page_number: 12,
        exercise: "ex1",
        body: "Find $\\sqrt{16}$.",
        question_type: "mcq",
        options: [{ key: "A", text: "4" }],
        correct_option: "A",
        source_book: "Number Play",
      },
      { documentId: "doc1", chapterNumber: 2 }
    );

    expect(snap?.id).toBe(kbQuestionCartId("abc-123"));
    expect(snap?.questionType).toBe("mcq");
    expect(snap?.meta.sourceBook).toBe("Number Play");
  });

  it("returns null for KB question without id", () => {
    expect(
      fromKbQuestion(
        {
          question_number: "1",
          page_number: 1,
          exercise: "ex",
          body: "test",
        },
        { documentId: "d", chapterNumber: 1 }
      )
    ).toBeNull();
  });

  it("maps generated draft to snapshot", () => {
    const draft: GeneratedQuestionDraft = {
      body: "Solve $x+1=2$.",
      question_type: "short_answer",
      answer: "1",
      solution_steps: ["Subtract 1"],
      hints: [],
      concepts: [],
      bloom_level: "Apply",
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
          question_type: "problem_solving",
          knowledge_points: [],
          difficulty: "medium",
          bloom_level: "Apply",
          generation_mode: "ISOMORPHIC_VARIANT",
          instruction: "",
        },
        referenceQuestionIds: [],
        theoryBlockIds: [],
        promptVersion: "v1",
      },
    };

    const snap = fromGeneratedDraft(draft, "sess-1", 0);
    expect(snap.id).toBe(generatedQuestionCartId("sess-1", 0));
    expect(snap.source).toBe("generated");
    expect(snap.questionType).toBe("short_answer");
  });

  it("maps physics generated question to snapshot", () => {
    const snap = fromPhysicsGenerated(
      {
        id: "pq-1",
        body: "A loop rotates in B.",
        question_type: "mcq",
        options: [{ key: "A", text: "1 N·m" }],
        correct_option: "A",
        answer: "A",
        solution_steps: ["Step 1"],
        difficulty: "medium",
        exam_tier: "JEE_ADVANCED",
        topic: "em",
        reference_id: "ref-1",
        reference_label: "Motor Q",
        mutation: "numeric",
        novelty_score: 80,
        verification_passed: true,
        validation: { P: 1, C: 1, L: 1 },
      },
      "sess-phys",
      0
    );
    expect(snap.id).toBe("phys:sess-phys:0");
    expect(snap.meta.sourceBook).toBe("Motor Q");
  });

  it("maps stored approved math draft to snapshot", () => {
    const snap = fromStoredMathDraft({
      id: "draft-abc",
      body: "Find $x$.",
      questionType: "short_answer",
      options: null,
      correctOption: null,
      answer: "5",
      solutionSteps: ["Step 1"],
      documentId: "doc-1",
      chapterNumber: 3,
    });
    expect(snap.id).toBe(approvedDraftCartId("draft-abc"));
    expect(snap.meta.chapterNumber).toBe(3);
  });

  it("maps stored approved physics draft to snapshot", () => {
    const snap = fromStoredPhysicsDraft({
      id: "draft-phys",
      body: "A block slides.",
      answer: "2 m/s",
      solutionSteps: ["Use energy"],
      meta: {
        question_type: "mcq",
        options: [{ key: "A", text: "2 m/s" }],
        correct_option: "A",
        exam_tier: "JEE_ADVANCED",
        reference_label: "Incline Q",
      },
    });
    expect(snap.id).toBe(approvedDraftCartId("draft-phys"));
    expect(snap.questionType).toBe("mcq");
    expect(snap.meta.sourceBook).toBe("Incline Q");
  });
});
