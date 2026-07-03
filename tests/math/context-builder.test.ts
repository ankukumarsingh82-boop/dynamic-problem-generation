import { describe, expect, it } from "vitest";
import {
  buildMathGenerationContext,
  extractMathKnowledgePoints,
} from "@/lib/math/context-builder";
import type { KbQuestionEnriched, TeacherGenerateForm } from "@/generation/types";

const form: TeacherGenerateForm = {
  documentId: "doc-1",
  chapterNumber: 3,
  difficulty: "MEDIUM",
  questionType: "all",
  count: 1,
};

const references: KbQuestionEnriched[] = [
  {
    question_number: "12",
    page_number: 45,
    exercise: "4.2",
    body: "Find the determinant of a 3×3 matrix.",
    question_id: "q-12",
    concepts: ["determinant", "matrices"],
  },
];

describe("buildMathGenerationContext", () => {
  it("returns exemplar-only context with empty theory and chunks", () => {
    const ctx = buildMathGenerationContext({ form, references });
    expect(ctx.theoryBlocks).toEqual([]);
    expect(ctx.textbookChunks).toEqual([]);
    expect(ctx.linkedTheory).toEqual([]);
    expect(ctx.referenceQuestions).toHaveLength(1);
    expect(ctx.subject).toBe("mathematics");
  });

  it("uses activeReferences when provided", () => {
    const ctx = buildMathGenerationContext({
      form,
      references: [
        ...references,
        { ...references[0], question_number: "13", question_id: "q-13" },
      ],
      activeReferences: references,
    });
    expect(ctx.referenceQuestions).toHaveLength(1);
    expect(ctx.referenceQuestions[0].question_number).toBe("12");
  });
});

describe("extractMathKnowledgePoints", () => {
  it("deduplicates concepts from references", () => {
    const points = extractMathKnowledgePoints(references);
    expect(points).toContain("determinant");
    expect(points).toContain("matrices");
  });
});
