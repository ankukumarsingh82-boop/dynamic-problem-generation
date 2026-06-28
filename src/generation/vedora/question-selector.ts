import type { BlueprintSlot, ExplainabilityBullet, GeneratedQuestionDraft } from "@/generation/types";
import {
  buildExplainabilityBullets,
  generateForVedoraSlot,
} from "@/generation/orchestrator";

export interface QuestionSelectorResult {
  selected: GeneratedQuestionDraft[];
  unfilledSlots: BlueprintSlot[];
  explainability: ExplainabilityBullet[];
}

export async function fillUnfilledSlots(opts: {
  documentId: string;
  chapterNumber: number;
  classLevel?: string;
  unfilledSlots: BlueprintSlot[];
}): Promise<QuestionSelectorResult> {
  const selected: GeneratedQuestionDraft[] = [];
  const explainTexts: string[] = [];

  for (const slot of opts.unfilledSlots) {
    const draft = await generateForVedoraSlot({
      slot,
      documentId: opts.documentId,
      chapterNumber: opts.chapterNumber,
      classLevel: opts.classLevel,
    });
    if (draft) {
      selected.push(draft);
      explainTexts.push(
        ...buildExplainabilityBullets([draft], [
          {
            question_number: slot.concept.slice(0, 20),
            source_book: "KB",
          },
        ])
      );
    }
  }

  return {
    selected,
    unfilledSlots: opts.unfilledSlots.filter((_, i) => !selected[i]),
    explainability: explainTexts.map((text) => ({ text })),
  };
}
