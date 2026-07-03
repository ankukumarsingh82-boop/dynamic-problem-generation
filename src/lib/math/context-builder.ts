import type {
  GenerationContext,
  KbQuestionEnriched,
  TeacherGenerateForm,
} from "@/generation/types";

/** Exemplar-only context — no KB embedding, theory, or chunk retrieval. */
export function buildMathGenerationContext(opts: {
  form: TeacherGenerateForm;
  references: KbQuestionEnriched[];
  /** When set, only these exemplars appear in the generation prompt (typically one active ref). */
  activeReferences?: KbQuestionEnriched[];
}): GenerationContext {
  const refs = opts.activeReferences?.length ? opts.activeReferences : opts.references;

  return {
    documentId: opts.form.documentId,
    classLevel: "jee",
    subject: "mathematics",
    chapterNumber: opts.form.chapterNumber,
    chapterName: refs[0]?.source_book,
    form: opts.form,
    referenceQuestions: refs,
    theoryBlocks: [],
    textbookChunks: [],
    linkedTheory: [],
  };
}

export function extractMathKnowledgePoints(references: KbQuestionEnriched[]): string[] {
  const fromRefs = references.flatMap((r) => r.concepts ?? []).filter(Boolean);
  const unique = [...new Set(fromRefs)];
  if (unique.length) return unique.slice(0, 3);
  return ["mathematics"];
}
