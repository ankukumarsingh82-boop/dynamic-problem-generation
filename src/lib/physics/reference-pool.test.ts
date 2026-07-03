import { describe, it, expect } from "vitest";
import { buildPhysicsReferencePoolEnriched } from "@/lib/physics/reference-pool";
import type { UploadedReference } from "@/generation/types";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";

const centralUpload: UploadedReference = {
  id: `${UPLOAD_REFERENCE_PREFIX}central`,
  body: "U(r)=kr^2/2 circular orbit angular momentum MCQ",
  question_number: "1",
  source_file: "jee.pdf",
  question_type: "mcq",
  difficulty: "HARD",
  concepts: ["central force", "circular motion"],
  cognitive_move: "equate central force to centripetal",
};

const inclineUpload: UploadedReference = {
  id: `${UPLOAD_REFERENCE_PREFIX}incline`,
  body: "block on incline friction coefficient mu",
  question_number: "2",
  source_file: "jee.pdf",
  question_type: "short_answer",
  difficulty: "MEDIUM",
};

describe("buildPhysicsReferencePoolEnriched", () => {
  it("uses only pinned references when pins are set", () => {
    const { enriched, physicsRefs } = buildPhysicsReferencePoolEnriched({
      examTier: "JEE_ADVANCED",
      topicSlug: "incline-friction",
      difficulty: "medium",
      count: 3,
      pinnedReferenceIds: [centralUpload.id],
      uploadedReferences: [centralUpload, inclineUpload],
    });

    expect(enriched).toHaveLength(1);
    expect(physicsRefs[0].id).toBe(centralUpload.id);
    expect(enriched[0].body).toContain("circular orbit");
  });

  it("prefers uploads only when no pins and uploads present", () => {
    const { enriched } = buildPhysicsReferencePoolEnriched({
      examTier: "JEE_ADVANCED",
      topicSlug: "incline-friction",
      difficulty: "medium",
      count: 2,
      uploadedReferences: [centralUpload, inclineUpload],
    });

    expect(enriched.every((r) => r.question_id?.startsWith(UPLOAD_REFERENCE_PREFIX))).toBe(
      true
    );
    expect(enriched.length).toBeGreaterThan(0);
  });
});
