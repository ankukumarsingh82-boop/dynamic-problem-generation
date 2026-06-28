import type { UploadedReference } from "@/generation/types";
import {
  enrichQuestion,
  filterQuestions,
  pickReferences,
  type KbQuestion,
} from "@/lib/kb/client";
import type { KbQuestionEnriched } from "@/generation/types";
import { uploadedReferencesToKbQuestions } from "@/lib/references/uploaded-to-kb";

export function buildReferencePool(opts: {
  kbQuestions: KbQuestion[];
  uploadedReferences?: UploadedReference[];
  difficulty: string;
  questionType: string;
  generateCount: number;
  pinnedReferenceIds?: string[];
}): KbQuestionEnriched[] {
  const kbFiltered = filterQuestions(opts.kbQuestions, opts.difficulty, opts.questionType);
  const uploads = uploadedReferencesToKbQuestions(opts.uploadedReferences ?? []);
  const uploadMeta = new Map(
    (opts.uploadedReferences ?? []).map((u) => [u.id, u])
  );
  const combined: KbQuestion[] = [...kbFiltered, ...uploads];

  if (!combined.length) {
    return [];
  }

  return pickReferences(combined, opts.generateCount, opts.pinnedReferenceIds).map((q) => {
    const enriched = enrichQuestion(q);
    const meta = q.question_id ? uploadMeta.get(q.question_id) : undefined;
    if (meta) {
      enriched.cognitive_move = meta.cognitive_move;
      enriched.cognitive_structure = meta.cognitive_structure;
    }
    return enriched;
  });
}
