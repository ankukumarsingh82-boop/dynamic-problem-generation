import type { UploadedReference } from "@/generation/types";
import type { KbQuestion } from "@/lib/kb/client";

export const UPLOAD_REFERENCE_PREFIX = "upload-";

export function isUploadedReferenceId(id: string): boolean {
  return id.startsWith(UPLOAD_REFERENCE_PREFIX);
}

export function uploadedToKbQuestion(ref: UploadedReference): KbQuestion {
  return {
    question_id: ref.id,
    question_number: ref.question_number,
    page_number: ref.page_number ?? 0,
    exercise: "uploaded",
    body: ref.body,
    question_type: ref.question_type,
    difficulty: ref.difficulty,
    concepts: ref.concepts,
    options: ref.options,
    correct_option: ref.correct_option ?? undefined,
    source_book: ref.source_file,
    bloom_level: ref.bloom_level,
  };
}

export function uploadedReferencesToKbQuestions(refs: UploadedReference[]): KbQuestion[] {
  return refs.map(uploadedToKbQuestion);
}
