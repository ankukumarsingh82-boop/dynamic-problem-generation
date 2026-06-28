import { describe, expect, it } from "vitest";
import { buildSections, sectionTotalMarks } from "@/lib/worksheet/section-builder";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

function snap(
  id: string,
  type: WorksheetQuestionSnapshot["questionType"]
): WorksheetQuestionSnapshot {
  return {
    id,
    source: "kb",
    body: `Question ${id}`,
    questionType: type,
    meta: {},
  };
}

describe("buildSections", () => {
  it("groups MCQ, short, and long into separate sections", () => {
    const sections = buildSections([
      snap("q1", "mcq"),
      snap("q2", "short_answer"),
      snap("q3", "mcq"),
      snap("q4", "long_answer"),
    ]);

    expect(sections).toHaveLength(3);
    expect(sections[0].label).toContain("Section A");
    expect(sections[0].questions).toHaveLength(2);
    expect(sections[1].label).toContain("Section B");
    expect(sections[1].questions).toHaveLength(1);
    expect(sections[2].label).toContain("Section C");
    expect(sections[2].questions).toHaveLength(1);
  });

  it("computes section total marks", () => {
    const sections = buildSections([snap("q1", "mcq"), snap("q2", "mcq")]);
    expect(sectionTotalMarks(sections[0])).toBe(2);
  });
});
