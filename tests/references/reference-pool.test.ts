import { describe, expect, it } from "vitest";
import { buildReferencePool } from "@/lib/references/reference-pool";
import type { UploadedReference } from "@/generation/types";
import type { KbQuestion } from "@/lib/kb/client";

const kbQ = (id: string, body: string): KbQuestion => ({
  question_id: id,
  question_number: "1",
  page_number: 1,
  exercise: "ex",
  body,
  difficulty: "MEDIUM",
  question_type: "short_answer",
});

const upload = (id: string, body: string): UploadedReference => ({
  id: `upload-${id}`,
  body,
  question_number: "1",
  source_file: "test.pdf",
});

describe("buildReferencePool", () => {
  it("merges KB and uploaded references", () => {
    const pool = buildReferencePool({
      kbQuestions: [kbQ("kb-1", "KB question one")],
      uploadedReferences: [upload("u1", "Uploaded question one")],
      difficulty: "MIXED",
      questionType: "all",
      generateCount: 5,
    });
    expect(pool.length).toBeGreaterThanOrEqual(2);
    expect(pool.some((r) => r.question_id === "kb-1")).toBe(true);
    expect(pool.some((r) => r.question_id === "upload-u1")).toBe(true);
  });

  it("uses only pinned references when pins are set", () => {
    const pool = buildReferencePool({
      kbQuestions: [kbQ("kb-1", "KB matrix question"), kbQ("kb-2", "KB question two")],
      uploadedReferences: [upload("u1", "Calculus upload"), upload("u2", "Upload two")],
      difficulty: "MIXED",
      questionType: "all",
      generateCount: 5,
      pinnedReferenceIds: ["upload-u1"],
    });
    expect(pool).toHaveLength(1);
    expect(pool[0].question_id).toBe("upload-u1");
    expect(pool[0].body).toContain("Calculus");
    expect(pool.some((r) => r.question_id === "kb-1")).toBe(false);
    expect(pool.some((r) => r.question_id === "upload-u2")).toBe(false);
  });

  it("uses only pinned KB references when pins are set", () => {
    const pool = buildReferencePool({
      kbQuestions: [kbQ("kb-1", "KB one"), kbQ("kb-2", "KB two")],
      uploadedReferences: [upload("u1", "Upload one")],
      difficulty: "MIXED",
      questionType: "all",
      generateCount: 3,
      pinnedReferenceIds: ["kb-2"],
    });
    expect(pool).toHaveLength(1);
    expect(pool[0].question_id).toBe("kb-2");
  });

  it("works with upload-only pool", () => {
    const pool = buildReferencePool({
      kbQuestions: [],
      uploadedReferences: [upload("u1", "Only upload")],
      difficulty: "MEDIUM",
      questionType: "all",
      generateCount: 3,
    });
    expect(pool).toHaveLength(1);
    expect(pool[0].body).toContain("Only upload");
  });
});
