import type { GenerationContext, KbQuestionEnriched } from "@/generation/types";
import type { PhysicsTeacherForm } from "@/physics/types";
import { physicsDocumentId } from "@/lib/physics/store";
import { physicsFormToTeacherForm } from "@/lib/physics/form-adapter";

export function buildPhysicsGenerationContext(opts: {
  form: PhysicsTeacherForm;
  references: KbQuestionEnriched[];
}): GenerationContext {
  return {
    documentId: physicsDocumentId(opts.form.topicSlug),
    classLevel: "jee",
    subject: "physics",
    chapterNumber: 0,
    chapterName: opts.form.topicSlug.replace(/-/g, " "),
    form: physicsFormToTeacherForm(opts.form),
    referenceQuestions: opts.references,
    theoryBlocks: [],
    textbookChunks: [],
    linkedTheory: [],
  };
}

export function extractPhysicsKnowledgePoints(references: KbQuestionEnriched[]): string[] {
  const fromRefs = references.flatMap((r) => r.concepts ?? []).filter(Boolean);
  const unique = [...new Set(fromRefs)];
  if (unique.length) return unique.slice(0, 3);
  return ["mechanics"];
}
