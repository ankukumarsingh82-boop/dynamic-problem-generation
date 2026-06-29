import { chatCompletion } from "@/lib/ai/chat";

export async function rephraseFlowery(body: string): Promise<string> {
  const raw = await chatCompletion({
    system: `You rewrite NCERT/Ganita Prakash math question stems in richer, more formal language.
Rules:
- Output ONLY the rephrased question stem as plain text
- Preserve ALL numbers, math notation, LaTeX, and meaning exactly
- Do not add options, answers, or solution steps
- Keep the same difficulty and topic`,
    user: `Rephrase this question stem in more polished, flowery language:\n\n${body}`,
    temperature: 0.5,
    maxTokens: 800,
  });
  const trimmed = raw.trim();
  return trimmed || body;
}

export function sampleExtendedForFlowery<T extends { sourceTier: string }>(
  items: T[],
  fraction = 0.5
): Set<number> {
  const indices = items
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => item.sourceTier === "extended")
    .map(({ i }) => i);

  const shuffled = [...indices].sort(() => Math.random() - 0.5);
  const take = Math.round(indices.length * fraction);
  return new Set(shuffled.slice(0, take));
}
