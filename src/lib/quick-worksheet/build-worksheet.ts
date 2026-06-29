import {
  getChapterById,
  getChaptersForClass,
  quickWorksheetTitle,
} from "@/lib/quick-worksheet/chapter-catalog";
import {
  allocateChapterSlot,
  pooledToSelected,
  splitCountAcrossChapters,
} from "@/lib/quick-worksheet/allocate-questions";
import { rephraseFlowery, sampleExtendedForFlowery } from "@/lib/quick-worksheet/flowery-rephrase";
import { generateGapFillQuestion } from "@/lib/quick-worksheet/llm-gap-fill";
import { buildChapterPools, type ChapterPools } from "@/lib/quick-worksheet/search-pools";
import { pooledToSnapshot } from "@/lib/quick-worksheet/snapshots";
import type {
  QuickWorksheetRequest,
  QuickWorksheetStats,
  SelectedQuestion,
  PooledQuestion,
} from "@/lib/quick-worksheet/types";
import { COUNT_CAPS } from "@/lib/quick-worksheet/types";
import { createWorksheet } from "@/lib/db/worksheet-store";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";
import type { WorksheetQuestionSnapshot, WorksheetQuestionType } from "@/types/worksheet";

const TYPE_ORDER: WorksheetQuestionType[] = [
  "mcq",
  "short_answer",
  "long_answer",
  "case_study",
];

function clampCounts(counts: QuickWorksheetRequest["counts"]) {
  return {
    mcq: Math.min(COUNT_CAPS.mcq, Math.max(0, counts.mcq ?? 0)),
    short_answer: Math.min(COUNT_CAPS.short_answer, Math.max(0, counts.short_answer ?? 0)),
    long_answer: Math.min(COUNT_CAPS.long_answer, Math.max(0, counts.long_answer ?? 0)),
    case_study: Math.min(COUNT_CAPS.case_study, Math.max(0, counts.case_study ?? 0)),
  };
}

export function validateQuickWorksheetRequest(req: QuickWorksheetRequest): string | null {
  const counts = clampCounts(req.counts);
  const total = counts.mcq + counts.short_answer + counts.long_answer + counts.case_study;
  if (!req.chapterIds?.length) return "Select at least one chapter.";
  if (total < 1) return "Set at least one question count greater than zero.";
  if (!getChaptersForClass(req.classLevel).length) return "No chapters available for this class.";
  for (const id of req.chapterIds) {
    if (!getChapterById(req.classLevel, id)) return `Unknown chapter: ${id}`;
  }
  return null;
}

export async function buildQuickWorksheet(req: QuickWorksheetRequest): Promise<{
  worksheetId: string;
  title: string;
  stats: QuickWorksheetStats;
  warnings: string[];
}> {
  const validationError = validateQuickWorksheetRequest(req);
  if (validationError) throw new Error(validationError);

  const counts = clampCounts(req.counts);
  const chapters = req.chapterIds
    .map((id) => getChapterById(req.classLevel, id))
    .filter((c): c is CatalogChapter => Boolean(c));

  const warnings: string[] = [];
  const usedIds = new Set<string>();
  const selected: SelectedQuestion[] = [];
  const generatedSnapshots = new Map<string, WorksheetQuestionSnapshot>();

  const poolsByChapter = new Map<string, ChapterPools>();
  const globalExemplars: PooledQuestion[] = [];

  for (const chapter of chapters) {
    const pools = await buildChapterPools(chapter, {
      classLevel: req.classLevel,
      difficulty: req.difficulty,
    });
    poolsByChapter.set(chapter.id, pools);
    if (pools.warnings.length) warnings.push(...pools.warnings);
    globalExemplars.push(...pools.all);
  }

  const requested =
    counts.mcq + counts.short_answer + counts.long_answer + counts.case_study;

  for (const questionType of TYPE_ORDER) {
    const totalForType = counts[questionType];
    if (totalForType <= 0) continue;

    const perChapter = splitCountAcrossChapters(totalForType, chapters.length);

    for (let ci = 0; ci < chapters.length; ci++) {
      const chapter = chapters[ci];
      const need = perChapter[ci] ?? 0;
      if (need <= 0) continue;

      const pools = poolsByChapter.get(chapter.id)!;
      const { selected: picked, shortfall } = allocateChapterSlot(
        pools,
        questionType,
        need,
        req.difficulty,
        usedIds
      );

      selected.push(...pooledToSelected(picked, questionType));

      let remaining = shortfall;
      while (remaining > 0) {
        const gap = await generateGapFillQuestion({
          chapter,
          classLevel: req.classLevel,
          questionType,
          difficulty: req.difficulty,
          exemplars: pools.all,
          globalExemplars,
        });
        if (!gap) {
          warnings.push(
            `Could not fill ${remaining} ${questionType.replace(/_/g, " ")} question(s) for "${chapter.displayName}".`
          );
          break;
        }
        generatedSnapshots.set(gap.id, gap);
        selected.push({
          snapshotId: gap.id,
          catalogChapterId: chapter.id,
          sourceTier: "generated",
          questionType,
        });
        remaining--;
      }
    }
  }

  const floweryIndices = sampleExtendedForFlowery(selected, 0.5);

  const snapshots: WorksheetQuestionSnapshot[] = [];
  let kbDirect = 0;
  let kbExtended = 0;
  let kbRephrased = 0;
  let llmGenerated = 0;

  for (let i = 0; i < selected.length; i++) {
    const sel = selected[i];

    if (sel.sourceTier === "generated") {
      const snap = generatedSnapshots.get(sel.snapshotId);
      if (snap) {
        snapshots.push(snap);
        llmGenerated++;
      }
      continue;
    }

    const pooled = sel.pooled!;
    let rephrasedBody: string | undefined;
    if (floweryIndices.has(i) && sel.sourceTier === "extended") {
      try {
        rephrasedBody = await rephraseFlowery(pooled.question.body || pooled.question.latex_body || "");
        kbRephrased++;
      } catch {
        warnings.push("Flowery rephrase failed for one question; using original stem.");
      }
    }

    const snap = pooledToSnapshot(pooled, { rephrasedBody });
    if (!snap) continue;
    snapshots.push(snap);
    if (sel.sourceTier === "direct") kbDirect++;
    else kbExtended++;
  }

  if (!snapshots.length) {
    const emptyChapters = chapters
      .filter((c) => (poolsByChapter.get(c.id)?.all.length ?? 0) === 0)
      .map((c) => c.displayName);
    const detail =
      emptyChapters.length > 0
        ? ` No questions found for: ${emptyChapters.join(", ")}.`
        : "";
    throw new Error(
      `No questions could be assembled.${detail} Try chapters that are in the KB (Power Play, Quadrilaterals, Number Play) or reduce counts.`
    );
  }

  const title = quickWorksheetTitle(
    req.classLevel,
    chapters.map((c) => c.displayName)
  );

  const doc = await createWorksheet({
    title,
    classLevel: `Class ${req.classLevel}`,
    subject: "mathematics",
    instructions: "Answer all questions.",
    questions: snapshots,
  });

  if (llmGenerated > 0) {
    warnings.push(`${llmGenerated} question(s) were AI-generated to fill KB gaps.`);
  }
  if (snapshots.length < requested) {
    warnings.push(
      `Delivered ${snapshots.length} of ${requested} requested questions.`
    );
  }

  const stats: QuickWorksheetStats = {
    kbDirect,
    kbExtended,
    kbRephrased,
    llmGenerated,
    requested,
    delivered: snapshots.length,
  };

  return {
    worksheetId: doc.id,
    title,
    stats,
    warnings,
  };
}
