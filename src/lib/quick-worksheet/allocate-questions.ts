import type { ChapterPools } from "@/lib/quick-worksheet/search-pools";
import { filterPoolByType, shufflePool } from "@/lib/quick-worksheet/search-pools";
import type { Difficulty } from "@/generation/types";
import type { PooledQuestion, SelectedQuestion } from "@/lib/quick-worksheet/types";
import { DIRECT_RATIO } from "@/lib/quick-worksheet/types";
import type { WorksheetQuestionType } from "@/types/worksheet";

export function splitCountAcrossChapters(
  total: number,
  chapterCount: number
): number[] {
  if (chapterCount <= 0 || total <= 0) return [];
  const base = Math.floor(total / chapterCount);
  const remainder = total % chapterCount;
  return Array.from({ length: chapterCount }, (_, i) => base + (i < remainder ? 1 : 0));
}

function pickFromPool(
  pool: PooledQuestion[],
  count: number,
  usedInRun: Set<string>
): PooledQuestion[] {
  const picked: PooledQuestion[] = [];
  for (const p of shufflePool(pool)) {
    const id = p.question.question_id;
    if (!id || usedInRun.has(id)) continue;
    picked.push(p);
    usedInRun.add(id);
    if (picked.length >= count) break;
  }
  return picked;
}

export function allocateChapterSlot(
  pools: ChapterPools,
  questionType: WorksheetQuestionType,
  need: number,
  difficulty: Difficulty,
  usedInRun: Set<string>
): { selected: PooledQuestion[]; shortfall: number } {
  if (need <= 0) return { selected: [], shortfall: 0 };

  const directPool = filterPoolByType(pools.direct, questionType);
  const extendedPool = filterPoolByType(pools.extended, questionType);

  const directTarget = Math.round(need * DIRECT_RATIO);
  const extendedTarget = need - directTarget;

  const selected: PooledQuestion[] = [];
  selected.push(...pickFromPool(directPool, directTarget, usedInRun));
  selected.push(...pickFromPool(extendedPool, extendedTarget, usedInRun));

  if (selected.length < need) {
    const remaining = need - selected.length;
    const overflow = shufflePool([
      ...filterPoolByType(pools.direct, questionType),
      ...filterPoolByType(pools.extended, questionType),
    ]).filter((p) => p.question.question_id && !usedInRun.has(p.question.question_id));
    selected.push(...pickFromPool(overflow, remaining, usedInRun));
  }

  if (selected.length < need && difficulty !== "MIXED") {
    const remaining = need - selected.length;
    const relaxed = shufflePool([
      ...filterPoolByType(pools.directRelaxed, questionType),
      ...filterPoolByType(pools.extendedRelaxed, questionType),
    ]).filter((p) => p.question.question_id && !usedInRun.has(p.question.question_id));
    selected.push(...pickFromPool(relaxed, remaining, usedInRun));
  }

  for (const p of selected) {
    if (p.question.question_id) usedInRun.add(p.question.question_id);
  }

  return {
    selected,
    shortfall: Math.max(0, need - selected.length),
  };
}

export function pooledToSelected(
  pooled: PooledQuestion[],
  questionType: WorksheetQuestionType
): SelectedQuestion[] {
  return pooled.map((p) => ({
    snapshotId: `kb:${p.question.question_id}`,
    catalogChapterId: p.catalogChapterId,
    sourceTier: p.sourceTier,
    questionType,
    pooled: p,
  }));
}
