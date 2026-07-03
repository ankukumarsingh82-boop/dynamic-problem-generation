/** Novelty score 0–100: higher when generated text/answer diverges from reference. */
export function noveltyScore(
  referenceText: string,
  candidateText: string,
  referenceAnswer: string,
  candidateAnswer: string
): number {
  const words = (s: string) =>
    new Set(s.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  const a = words(referenceText);
  const b = words(candidateText);
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const textOverlap = a.size ? inter / a.size : 0;
  const ansSame = referenceAnswer.trim() === candidateAnswer.trim();
  const structural = 1 - textOverlap;
  const numericNovel = ansSame ? 0.3 : 1;
  return Math.round((structural * 0.6 + numericNovel * 0.4) * 100);
}
