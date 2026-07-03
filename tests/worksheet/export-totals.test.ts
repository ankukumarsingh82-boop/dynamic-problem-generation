import { describe, expect, it } from "vitest";
import { worksheetQuestionCount, worksheetTotalMarks } from "@/lib/worksheet/export-totals";
import type { WorksheetDocument } from "@/types/worksheet";

const sampleDoc: WorksheetDocument = {
  id: "w1",
  title: "Test",
  sections: [
    {
      id: "section-a",
      label: "Section A",
      marksPerQuestion: 1,
      questions: [
        {
          id: "q1",
          source: "generated",
          marks: 1,
          order: 0,
          originalContent: {
            id: "q1",
            source: "generated",
            body: "Q1",
            questionType: "mcq",
            meta: {},
          },
        },
        {
          id: "q2",
          source: "generated",
          marks: 1,
          order: 1,
          originalContent: {
            id: "q2",
            source: "generated",
            body: "Q2",
            questionType: "mcq",
            meta: {},
          },
        },
      ],
    },
    {
      id: "section-b",
      label: "Section B",
      marksPerQuestion: 2,
      questions: [
        {
          id: "q3",
          source: "generated",
          marks: 2,
          order: 0,
          originalContent: {
            id: "q3",
            source: "generated",
            body: "Q3",
            questionType: "short_answer",
            meta: {},
          },
        },
      ],
    },
  ],
  createdAt: "",
  updatedAt: "",
};

describe("export-totals", () => {
  it("sums marks across sections", () => {
    expect(worksheetTotalMarks(sampleDoc)).toBe(4);
  });

  it("counts questions", () => {
    expect(worksheetQuestionCount(sampleDoc)).toBe(3);
  });
});
