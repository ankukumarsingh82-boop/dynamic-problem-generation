import { describe, expect, it } from "vitest";
import { analyzeExemplar } from "@/generation/analyze/exemplar-analyzer";
import { buildProblemRequestFromForm } from "@/generation/request/problem-request-builder";
import { routeValidation } from "@/generation/validate/router";
import { isNearDuplicate, textSimilarity } from "@/generation/validate/duplicate-check";
import { mpgAverage } from "@/generation/validate/mpg-scorer";
import { filterQuestions } from "@/lib/kb/client";

describe("problem-request-builder", () => {
  it("builds instruction with knowledge points", () => {
    const req = buildProblemRequestFromForm(
      {
        documentId: "x",
        chapterNumber: 5,
        difficulty: "MEDIUM",
        questionType: "mcq",
        count: 3,
      },
      ["divisibility", "digital root"]
    );
    expect(req.knowledge_points).toContain("divisibility");
    expect(req.instruction).toContain("\\boxed{}");
    expect(req.question_type).toBe("mcq");
  });
});

describe("exemplar-analyzer", () => {
  it("detects always-sometimes-never pattern", () => {
    const pattern = analyzeExemplar({
      question_number: "3",
      page_number: 11,
      exercise: "4.1",
      body: "Determine whether it is always true, sometimes true, or never true that the sum of two even numbers is a multiple of 4.",
    });
    expect(pattern.structure).toBe("always_sometimes_never");
  });
});

describe("validation router", () => {
  it("routes tri-state correctly", () => {
    expect(routeValidation(1, 1)).toBe("ACCEPT");
    expect(routeValidation(0, 0)).toBe("REFINE");
    expect(routeValidation(1, 0)).toBe("REFINE");
    expect(routeValidation(0, 1)).toBe("REFINE");
  });
});

describe("duplicate-check", () => {
  it("flags near duplicates", () => {
    const a = "Find the sum of four consecutive numbers is 34";
    const b = "Find the sum of four consecutive numbers is 34 what are they";
    expect(textSimilarity(a, b)).toBeGreaterThan(0.5);
    expect(isNearDuplicate(b, [a], 0.4)).toBe(true);
  });
});

describe("filterQuestions", () => {
  it("filters by difficulty and type", () => {
    const qs = filterQuestions(
      [
        {
          question_number: "1",
          page_number: 1,
          exercise: "e",
          body: "b",
          difficulty: "EASY",
          question_type: "mcq",
        },
        {
          question_number: "2",
          page_number: 2,
          exercise: "e",
          body: "b2",
          difficulty: "HARD",
          question_type: "short_answer",
        },
      ],
      "EASY",
      "mcq"
    );
    expect(qs).toHaveLength(1);
    expect(qs[0].question_number).toBe("1");
  });
});

describe("mpg-scorer", () => {
  it("computes average", () => {
    const avg = mpgAverage({
      LF: 8,
      LC: 9,
      CC: 8,
      AC: 8,
      AA: 9,
      KR: 8,
      DA: 8,
      TA: 9,
    });
    expect(avg).toBeGreaterThan(8);
  });
});
