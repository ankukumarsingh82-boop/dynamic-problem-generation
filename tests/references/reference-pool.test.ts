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

  it("respects pinned upload ids", () => {
    const pool = buildReferencePool({
      kbQuestions: [kbQ("kb-1", "KB question"), kbQ("kb-2", "KB question two")],
      uploadedReferences: [upload("u1", "Upload one"), upload("u2", "Upload two")],
      difficulty: "MIXED",
      questionType: "all",
      generateCount: 5,
      pinnedReferenceIds: ["upload-u2"],
    });
    expect(pool.some((r) => r.question_id === "upload-u2")).toBe(true);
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
