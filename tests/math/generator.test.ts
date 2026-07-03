import { describe, expect, it } from "vitest";
import { formatMathContext } from "@/lib/math/generate/generator";
import { buildMathGenerationContext } from "@/lib/math/context-builder";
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
    body: "Find the area of triangle with vertices $(1,2,3)$, $(4,5,6)$, $(7,8,9)$.",
    question_id: "q-12",
    concepts: ["3d geometry"],
    question_type: "mcq",
    difficulty: "HARD",
  },
];

describe("formatMathContext", () => {
  it("produces short exemplar-only context without theory sections", () => {
    const ctx = buildMathGenerationContext({ form, references });
    const text = formatMathContext(ctx);
    expect(text).toContain("SUBJECT: mathematics");
    expect(text).toContain("EXEMPLARS:");
    expect(text).not.toContain("THEORY");
    expect(text).not.toContain("TEXTBOOK CHUNKS");
    expect(text.length).toBeLessThan(5000);
  });
});
