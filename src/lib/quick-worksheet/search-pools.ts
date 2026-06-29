import type { KbQuestion } from "@/lib/kb/client";
import { listQuestions, searchQuestions } from "@/lib/kb/client";
import { classLevelToKb } from "@/lib/quick-worksheet/chapter-catalog";
import { resolveKbBinding } from "@/lib/quick-worksheet/kb-bindings";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";
import type { Difficulty } from "@/generation/types";
import type { PooledQuestion, SourceTier } from "@/lib/quick-worksheet/types";
import type { WorksheetQuestionType } from "@/types/worksheet";

export function normalizeKbQuestionType(raw?: string): WorksheetQuestionType {
  const t = (raw ?? "short_answer").toLowerCase().replace(/-/g, "_");
  if (t === "mcq") return "mcq";
  if (t === "case_study") return "case_study";
  if (t === "long_answer" || t === "long") return "long_answer";
  if (t === "short_answer" || t === "short") return "short_answer";
  return "short_answer";
}

export function matchesDifficulty(q: KbQuestion, difficulty: Difficulty): boolean {
  if (difficulty === "MIXED") return true;
  if (!q.difficulty) return true;
  return q.difficulty.toUpperCase() === difficulty;
}

export function matchesType(q: KbQuestion, questionType: WorksheetQuestionType): boolean {
  return normalizeKbQuestionType(q.question_type) === questionType;
}

export interface ChapterPools {
  catalogChapterId: string;
  direct: PooledQuestion[];
  extended: PooledQuestion[];
  directRelaxed: PooledQuestion[];
  extendedRelaxed: PooledQuestion[];
  all: PooledQuestion[];
  warnings: string[];
}

function toPooled(
  q: KbQuestion,
  chapter: CatalogChapter,
  tier: SourceTier,
  term: string
): PooledQuestion | null {
  if (!q.question_id) return null;
  return {
    question: q,
    catalogChapterId: chapter.id,
    sourceTier: tier,
    searchTerm: term,
  };
}

async function fetchDirectQuestions(
  chapter: CatalogChapter,
  classLevel: string
): Promise<KbQuestion[]> {
  const binding = await resolveKbBinding(chapter);
  if (!binding) return [];

  return listQuestions({
    documentId: binding.documentId,
    chapterNumber: binding.chapterNumber,
    limit: 200,
  });
}

async function fetchExtendedQuestions(
  term: string,
  classLevel: string,
  binding?: { documentId: string; chapterNumber: number }
): Promise<KbQuestion[]> {
  const kbClass = classLevelToKb(classLevel);
  const res = await searchQuestions({
    query: term,
    class_level: kbClass,
    subject: "mathematics",
    document_id: binding?.documentId,
    chapter_number: binding?.chapterNumber,
    limit: 50,
  });
  return res.items ?? [];
}

export async function buildChapterPools(
  chapter: CatalogChapter,
  opts: {
    classLevel: string;
    difficulty: Difficulty;
  }
): Promise<ChapterPools> {
  const direct: PooledQuestion[] = [];
  const extended: PooledQuestion[] = [];
  const directRelaxed: PooledQuestion[] = [];
  const extendedRelaxed: PooledQuestion[] = [];
  const all: PooledQuestion[] = [];
  const warnings: string[] = [];
  const seenThisChapter = new Set<string>();

  const binding = await resolveKbBinding(chapter);
  if (!binding) {
    warnings.push(`"${chapter.displayName}" is not yet available in the Knowledge Base.`);
  }

  const addQuestion = (
    q: KbQuestion,
    tier: SourceTier,
    term: string,
    strict: boolean
  ) => {
    const id = q.question_id;
    if (!id || seenThisChapter.has(id)) return;
    const pooled = toPooled(q, chapter, tier, term);
    if (!pooled) return;

    seenThisChapter.add(id);
    all.push(pooled);

    const relaxedTarget = tier === "direct" ? directRelaxed : extendedRelaxed;
    relaxedTarget.push(pooled);

    if (strict && matchesDifficulty(q, opts.difficulty)) {
      const strictTarget = tier === "direct" ? direct : extended;
      strictTarget.push(pooled);
    }
  };

  const strictDiff = opts.difficulty === "MIXED" ? null : opts.difficulty;

  if (binding) {
    const directQs = await fetchDirectQuestions(chapter, opts.classLevel);
    for (const q of directQs) {
      addQuestion(q, "direct", chapter.displayName, true);
      if (strictDiff) addQuestion(q, "direct", chapter.displayName, false);
    }
  }

  for (const term of chapter.extendedTerms) {
    try {
      const extendedQs = await fetchExtendedQuestions(term, opts.classLevel, binding ?? undefined);
      for (const q of extendedQs) {
        const isDirectDup = binding && q.question_id && seenThisChapter.has(q.question_id);
        if (isDirectDup) continue;
        addQuestion(q, "extended", term, true);
        if (strictDiff) addQuestion(q, "extended", term, false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "search failed";
      warnings.push(`Extended search for "${term}" failed: ${msg}`);
    }
  }

  return {
    catalogChapterId: chapter.id,
    direct,
    extended,
    directRelaxed,
    extendedRelaxed,
    all,
    warnings,
  };
}

export function filterPoolByType(
  pool: PooledQuestion[],
  questionType: WorksheetQuestionType
): PooledQuestion[] {
  return pool.filter((p) => matchesType(p.question, questionType));
}

export function shufflePool<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}
