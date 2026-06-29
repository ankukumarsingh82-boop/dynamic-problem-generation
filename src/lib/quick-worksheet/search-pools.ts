import type { KbQuestion } from "@/lib/kb/client";
import { searchQuestions, type SearchQuestionsParams } from "@/lib/kb/client";
import { embedQuery } from "@/lib/kb/embed";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";
import { classLevelToKb } from "@/lib/quick-worksheet/chapter-catalog";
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

async function searchTerm(
  term: string,
  classLevel: string,
  difficulty: Difficulty | null
): Promise<KbQuestion[]> {
  const embedding = await embedQuery(term);
  const body: SearchQuestionsParams = {
    query: term,
    class_level: classLevelToKb(classLevel),
    subject: "mathematics",
    limit: 80,
  };
  if (difficulty) body.difficulty = difficulty.toLowerCase();
  if (embedding) body.query_embedding = embedding;

  try {
    const res = await searchQuestions(body);
    return res.items ?? [];
  } catch {
    return [];
  }
}

export interface ChapterPools {
  catalogChapterId: string;
  /** Strict difficulty match */
  direct: PooledQuestion[];
  extended: PooledQuestion[];
  /** Any difficulty (relaxed) */
  directRelaxed: PooledQuestion[];
  extendedRelaxed: PooledQuestion[];
  /** All pooled for exemplars / LLM */
  all: PooledQuestion[];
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
  const seenThisChapter = new Set<string>();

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

  const strictDiff =
    opts.difficulty === "MIXED" ? null : opts.difficulty;

  for (const term of chapter.directTerms) {
    const strictQs = await searchTerm(term, opts.classLevel, strictDiff);
    for (const q of strictQs) addQuestion(q, "direct", term, true);

    if (strictDiff) {
      const relaxedQs = await searchTerm(term, opts.classLevel, null);
      for (const q of relaxedQs) addQuestion(q, "direct", term, false);
    }
  }

  for (const term of chapter.extendedTerms) {
    const strictQs = await searchTerm(term, opts.classLevel, strictDiff);
    for (const q of strictQs) addQuestion(q, "extended", term, true);

    if (strictDiff) {
      const relaxedQs = await searchTerm(term, opts.classLevel, null);
      for (const q of relaxedQs) addQuestion(q, "extended", term, false);
    }
  }

  return {
    catalogChapterId: chapter.id,
    direct,
    extended,
    directRelaxed,
    extendedRelaxed,
    all,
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
