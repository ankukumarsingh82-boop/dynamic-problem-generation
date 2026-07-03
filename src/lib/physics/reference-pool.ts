import type { KbQuestionEnriched } from "@/generation/types";
import type { UploadedReference } from "@/generation/types";
import type { PhysicsLayer1Question, PhysicsTeacherForm } from "@/physics/types";
import { enrichQuestion, filterQuestions, pickReferences, type KbQuestion } from "@/lib/kb/client";
import {
  isUploadedReferenceId,
  uploadedReferencesToKbQuestions,
} from "@/lib/references/uploaded-to-kb";
import { physicsDifficultyToKb } from "@/lib/physics/form-adapter";
import { listLayer1Questions } from "@/lib/physics/layer1";

export interface PhysicsReference {
  id: string;
  label: string;
  source: "layer1" | "upload";
  body: string;
  layer1?: PhysicsLayer1Question;
  uploaded?: UploadedReference;
}

function layer1ToKbQuestion(q: PhysicsLayer1Question): KbQuestion {
  return {
    question_id: q.id,
    question_number: q.id,
    page_number: 0,
    exercise: q.subtopic,
    body: q.body,
    question_type: q.format === "mcq" ? "mcq" : "short_answer",
    difficulty: q.difficulty.toUpperCase(),
    concepts: q.tags,
    answer: q.official_answer,
    solution_steps: q.solution_steps,
    source_book: q.source,
  };
}

function enrichedToPhysicsReference(
  q: KbQuestionEnriched,
  uploadMeta: Map<string, UploadedReference>,
  layer1Pool: PhysicsLayer1Question[]
): PhysicsReference {
  const id = q.question_id ?? q.question_number;
  if (isUploadedReferenceId(id)) {
    const uploaded = uploadMeta.get(id);
    return {
      id,
      label: uploaded?.source_file ?? id,
      source: "upload",
      body: q.body,
      uploaded,
    };
  }
  const layer1 = layer1Pool.find((p) => p.id === id);
  return {
    id,
    label: layer1?.source ?? id,
    source: "layer1",
    body: q.body,
    layer1,
  };
}

/** When pins are set, use only pinned exemplars (no auto-fill from pool). */
function pickPhysicsReferences(
  combined: KbQuestion[],
  form: PhysicsTeacherForm
): KbQuestion[] {
  const pinnedIds = form.pinnedReferenceIds ?? [];
  if (pinnedIds.length > 0) {
    return pinnedIds
      .map((id) => combined.find((q) => q.question_id === id))
      .filter((q): q is KbQuestion => Boolean(q))
      .slice(0, 3);
  }
  return pickReferences(combined, form.count, pinnedIds);
}

/** Math-style reference pool: Layer 1 seeds + uploads merged and picked. */
export function buildPhysicsReferencePoolEnriched(form: PhysicsTeacherForm): {
  enriched: KbQuestionEnriched[];
  physicsRefs: PhysicsReference[];
} {
  const layer1Pool = listLayer1Questions({
    topicSlug: form.topicSlug,
    examTier: form.examTier,
  });
  const layer1Kb = layer1Pool.map(layer1ToKbQuestion);
  const uploads = form.uploadedReferences ?? [];
  const uploadMeta = new Map(uploads.map((u) => [u.id, u]));
  const uploadKb = uploadedReferencesToKbQuestions(uploads);

  const difficulty = physicsDifficultyToKb(form.difficulty);
  const filteredLayer1 = filterQuestions(layer1Kb, difficulty, "all");

  const pinnedIds = form.pinnedReferenceIds ?? [];
  const hasLayer1Pin = pinnedIds.some((id) => !isUploadedReferenceId(id));
  const uploadsOnly =
    uploadKb.length > 0 && !hasLayer1Pin && pinnedIds.length === 0;

  const combined: KbQuestion[] = uploadsOnly
    ? uploadKb
    : [...filteredLayer1, ...uploadKb];

  if (!combined.length) {
    return { enriched: [], physicsRefs: [] };
  }

  const picked = pickPhysicsReferences(combined, form);
  const enriched = picked.map((q) => {
    const e = enrichQuestion(q);
    const meta = q.question_id ? uploadMeta.get(q.question_id) : undefined;
    if (meta) {
      e.cognitive_move = meta.cognitive_move;
      e.cognitive_structure = meta.cognitive_structure;
    }
    return e;
  });

  const physicsRefs = enriched.map((q) =>
    enrichedToPhysicsReference(q, uploadMeta, layer1Pool)
  );

  return { enriched, physicsRefs };
}

/** @deprecated Use buildPhysicsReferencePoolEnriched */
export function buildPhysicsReferencePool(form: PhysicsTeacherForm): PhysicsReference[] {
  return buildPhysicsReferencePoolEnriched(form).physicsRefs;
}
