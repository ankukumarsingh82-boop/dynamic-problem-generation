export function textSimilarity(a: string, b: string): number {
  const ta = new Set(a.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  const tb = new Set(b.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter++;
  return inter / Math.max(ta.size, tb.size);
}

export function isNearDuplicate(candidate: string, references: string[], threshold = 0.92): boolean {
  return references.some((ref) => textSimilarity(candidate, ref) >= threshold);
}

export function isNearDuplicateSession(
  candidate: string,
  sessionBodies: string[],
  threshold = 0.85
): boolean {
  return sessionBodies.some((b) => textSimilarity(candidate, b) >= threshold);
}
