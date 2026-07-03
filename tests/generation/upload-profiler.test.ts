import { describe, expect, it } from "vitest";
import { heuristicProfile } from "@/generation/analyze/upload-profiler";
import {
  buildProblemRequestFromExemplars,
  violatesMcqContract,
} from "@/generation/request/problem-request-from-exemplars";
import {
  detectMcqOptionsFromBody,
  inferDifficultyFromMath,
  isMcqStructure,
  normalizeExtractedReference,
  parseSourceLabel,
} from "@/lib/references/normalize-mcq";
import type { UploadedReference } from "@/generation/types";

const jeeMcq: UploadedReference = {
  id: "upload-1",
  body: `37. Let $-\\frac{\\pi}{6} < \\theta < -\\frac{\\pi}{12}$. Suppose $\\alpha_1$ and $\\beta_1$ are the roots...
  (A) $2(\\sec\\theta - \\tan\\theta)$
  (B) $2\\sec\\theta$
  (C) $2\\tan\\theta$
  (D) $0$`,
  question_number: "37",
  source_file: "JEE-ADVANCED-2016.pdf",
  question_type: "mcq",
  difficulty: "HARD",
  concepts: ["trigonometric identities", "quadratic roots"],
  options: [
    { key: "A", text: "2(secθ - tanθ)" },
    { key: "B", text: "2secθ" },
    { key: "C", text: "2tanθ" },
    { key: "D", text: "0" },
  ],
};

describe("MCQ structure detection", () => {
  it("detects MCQ options from body", () => {
    const opts = detectMcqOptionsFromBody(jeeMcq.body);
    expect(opts.length).toBeGreaterThanOrEqual(4);
  });

  it("recognizes structural MCQ even without question_type", () => {
    expect(
      isMcqStructure({
        body: jeeMcq.body,
        options: undefined,
        question_type: undefined,
      })
    ).toBe(true);
  });

  it("normalizes extracted ref to mcq with options", () => {
    const normalized = normalizeExtractedReference({
      id: "x",
      body: jeeMcq.body,
      question_number: "37",
      source_file: "test.png",
      question_type: "short_answer",
    });
    expect(normalized.question_type).toBe("mcq");
    expect(normalized.options?.length).toBe(4);
  });

  it("infers difficulty from math not exam name", () => {
    expect(inferDifficultyFromMath(jeeMcq.body)).toBe("MEDIUM");
    expect(parseSourceLabel("JEE-ADVANCED-2016.pdf")).toBe("JEE Advanced 2016");
  });
});

describe("upload-profiler heuristics", () => {
  it("profiles trig MCQ as mcq from structure", () => {
    const p = heuristicProfile({
      id: "upload-x",
      body: jeeMcq.body,
      question_number: "1",
      source_file: "JEE Advanced paper",
    });
    expect(p.question_type).toBe("mcq");
    expect(p.options?.length).toBeGreaterThanOrEqual(4);
    expect(p.generation_mode_hint).toBe("MISCONCEPTION_PROBE");
    expect(p.source_label).toBeDefined();
  });
});

describe("buildProblemRequestFromExemplars", () => {
  it("uses upload MCQ profile over form all-types", () => {
    const req = buildProblemRequestFromExemplars({
      form: {
        documentId: "x",
        chapterNumber: 2,
        difficulty: "MEDIUM",
        questionType: "all",
        count: 3,
        uploadedReferences: [jeeMcq],
        pinnedReferenceIds: ["upload-1"],
      },
      knowledgePoints: ["Chapter 2 topics"],
      references: [
        {
          question_id: "upload-1",
          question_number: "37",
          page_number: 0,
          exercise: "uploaded",
          body: jeeMcq.body,
          question_type: "mcq",
          difficulty: "HARD",
          concepts: jeeMcq.concepts,
          options: jeeMcq.options,
        },
      ],
    });
    expect(req.question_type).toBe("mcq");
    expect(req.difficulty).toBe("hard");
    expect(req.knowledge_points).toContain("trigonometric identities");
    expect(req.generation_mode).toBe("MISCONCEPTION_PROBE");
    expect(req.instruction).not.toMatch(/matching exam style/i);
  });
});

describe("violatesMcqContract", () => {
  it("flags non-mcq output when mcq requested", () => {
    expect(
      violatesMcqContract(
        { question_type: "short_answer", options: [], correct_option: null },
        {
          question_type: "mcq",
          knowledge_points: [],
          difficulty: "hard",
          bloom_level: "apply",
          generation_mode: "MISCONCEPTION_PROBE",
          instruction: "",
        }
      )
    ).toBe(true);
  });

  it("flags missing options when stem says which of the following", () => {
    expect(
      violatesMcqContract(
        {
          body: "Which one of the following pairs (v, L) is correct?",
          question_type: "short_answer",
          options: undefined,
          correct_option: null,
        },
        {
          question_type: "problem_solving",
          knowledge_points: [],
          difficulty: "medium",
          bloom_level: "apply",
          generation_mode: "ISOMORPHIC_VARIANT",
          instruction: "",
        }
      )
    ).toBe(true);
  });

  it("passes when stem is mcq-like and four options present", () => {
    expect(
      violatesMcqContract(
        {
          body: "Which of the following is true?",
          question_type: "mcq",
          options: [
            { key: "A", text: "1" },
            { key: "B", text: "2" },
            { key: "C", text: "3" },
            { key: "D", text: "4" },
          ],
          correct_option: "B",
        },
        {
          question_type: "problem_solving",
          knowledge_points: [],
          difficulty: "medium",
          bloom_level: "apply",
          generation_mode: "ISOMORPHIC_VARIANT",
          instruction: "",
        }
      )
    ).toBe(false);
  });
});
