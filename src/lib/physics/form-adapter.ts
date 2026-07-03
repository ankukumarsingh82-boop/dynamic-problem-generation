import type { Difficulty, TeacherGenerateForm } from "@/generation/types";
import type { PhysicsDifficulty, PhysicsTeacherForm } from "@/physics/types";
import { physicsDocumentId } from "@/lib/physics/store";

export function physicsDifficultyToKb(d: PhysicsDifficulty): Difficulty {
  return d.toUpperCase() as Difficulty;
}

/** Adapter so physics uploads use the same Wan exemplar helpers as math. */
export function physicsFormToTeacherForm(form: PhysicsTeacherForm): TeacherGenerateForm {
  return {
    documentId: physicsDocumentId(form.topicSlug),
    chapterNumber: 0,
    difficulty: physicsDifficultyToKb(form.difficulty),
    questionType: "all",
    count: form.count,
    pinnedReferenceIds: form.pinnedReferenceIds,
    uploadedReferences: form.uploadedReferences,
  };
}
