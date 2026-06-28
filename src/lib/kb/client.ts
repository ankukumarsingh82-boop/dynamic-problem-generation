/**
 * Server-side Curriculum KB client. KB_API_KEY never exposed to browser.
 */

export interface KbBook {
  document_id: string;
  source_book: string;
  class_level: string | number;
  subject: string;
  page_count: number;
}

export interface KbBookWithChapters extends KbBook {
  chapters: KbChapter[];
}

export interface KbChapter {
  chapter_number: number;
  question_count: number;
  chapter_name?: string;
}

export interface KbQuestionOption {
  key: string;
  text: string;
}

export interface KbQuestion {
  question_number: string;
  page_number: number;
  exercise: string;
  body: string;
  image_url?: string | null;
  question_id?: string;
  question_type?: string;
  difficulty?: string;
  concepts?: string[] | unknown;
  options?: KbQuestionOption[];
  correct_option?: string | null;
  answer?: string | null;
  solution_steps?: string[] | unknown;
  latex_body?: string | null;
  case_passage?: string | null;
  source_book?: string;
  bloom_level?: string;
}

export interface ListQuestionsParams {
  documentId: string;
  chapterNumber?: number;
  exercise?: string;
  limit?: number;
  offset?: number;
}

export interface SearchQuestionsParams {
  query: string;
  query_embedding?: number[];
  document_id?: string;
  class_level?: string;
  subject?: string;
  chapter_number?: number;
  difficulty?: string;
  limit?: number;
}

export class KbApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "KbApiError";
  }
}

function getKbConfig(): { baseUrl: string; apiKey: string } {
  const baseUrl = process.env.KB_API_BASE_URL?.replace(/\/$/, "");
  const apiKey = process.env.KB_API_KEY;

  if (!baseUrl) {
    throw new Error("KB_API_BASE_URL is not set. Add it to .env");
  }
  if (!apiKey) {
    throw new Error("KB_API_KEY is not set. Add it to .env");
  }

  return { baseUrl, apiKey };
}

export async function kbFetch<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const { baseUrl, apiKey } = getKbConfig();

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-KB-API-Key": apiKey,
      Authorization: `Bearer ${apiKey}`,
      ...init?.headers,
    },
    signal: init?.signal ?? AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const text = await res.text();
    let message = text.slice(0, 500);
    try {
      const parsed = JSON.parse(text) as { detail?: string; error?: string; message?: string };
      message = parsed.detail ?? parsed.error ?? parsed.message ?? message;
    } catch {
      // keep raw
    }
    throw new KbApiError(res.status, message || `KB API error (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export async function listBooks(): Promise<KbBook[]> {
  const data = await kbFetch<KbBook[] | { items?: KbBook[]; books?: KbBook[] }>(
    "/kb/library?limit=100"
  );
  return Array.isArray(data) ? data : (data.items ?? data.books ?? []);
}

function normalizeChapter(raw: KbChapter): KbChapter | null {
  const n = raw.chapter_number as unknown;
  const chapter_number = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(chapter_number)) return null;
  return { ...raw, chapter_number };
}

export async function listChapters(documentId: string): Promise<KbChapter[]> {
  const data = await kbFetch<KbChapter[] | { items?: KbChapter[]; chapters?: KbChapter[] }>(
    `/kb/books/${encodeURIComponent(documentId)}/chapters`
  );
  const raw = Array.isArray(data) ? data : (data.items ?? data.chapters ?? []);
  return raw
    .map(normalizeChapter)
    .filter((c): c is KbChapter => c !== null && c.question_count > 0);
}

/** Books that have at least one chapter with ingested questions (for teacher UI). */
export async function listBooksWithChapters(): Promise<KbBookWithChapters[]> {
  const books = await listBooks();
  const enriched = await Promise.all(
    books.map(async (book) => {
      try {
        const chapters = await listChapters(book.document_id);
        return chapters.length ? { ...book, chapters } : null;
      } catch {
        return null;
      }
    })
  );
  return enriched.filter((book): book is KbBookWithChapters => book !== null);
}

export async function listQuestions(params: ListQuestionsParams): Promise<KbQuestion[]> {
  const qs = new URLSearchParams();
  qs.set("document_id", params.documentId);
  if (params.chapterNumber != null) qs.set("chapter_number", String(params.chapterNumber));
  if (params.exercise) qs.set("exercise", params.exercise);
  if (params.limit != null) qs.set("limit", String(params.limit));
  if (params.offset != null) qs.set("offset", String(params.offset));

  const data = await kbFetch<KbQuestion[] | { items?: KbQuestion[]; questions?: KbQuestion[] }>(
    `/kb/questions/list?${qs.toString()}`
  );
  return Array.isArray(data) ? data : (data.items ?? data.questions ?? []);
}

export async function getQuestion(questionId: string): Promise<KbQuestion> {
  return kbFetch<KbQuestion>(`/kb/questions/${encodeURIComponent(questionId)}`);
}

export async function getQuestionTheory(questionId: string): Promise<{ items?: unknown[] }> {
  return kbFetch(`/kb/questions/${encodeURIComponent(questionId)}/theory`);
}

export async function searchTheory(body: Record<string, unknown>) {
  return kbFetch<{ items?: unknown[] }>("/kb/search/theory", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function searchQuestions(body: SearchQuestionsParams) {
  return kbFetch<{ items?: KbQuestion[] }>("/kb/search/questions", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function searchChunks(body: Record<string, unknown>) {
  return kbFetch<{ items?: unknown[] }>("/kb/search/chunks", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getTheoryBlocks(documentId: string, chapterNumber: number) {
  const qs = new URLSearchParams({
    document_id: documentId,
    chapter_number: String(chapterNumber),
  });
  return kbFetch<{ items?: unknown[] }>(`/kb/theory/blocks?${qs.toString()}`);
}

export function enrichQuestion(q: KbQuestion): import("@/generation/types").KbQuestionEnriched {
  const concepts = Array.isArray(q.concepts)
    ? (q.concepts as string[])
    : typeof q.concepts === "string"
      ? [q.concepts]
      : [];
  const steps = Array.isArray(q.solution_steps) ? (q.solution_steps as string[]) : [];

  return {
    question_id: q.question_id,
    question_number: q.question_number,
    page_number: q.page_number,
    exercise: q.exercise,
    body: q.body,
    question_type: q.question_type,
    difficulty: q.difficulty,
    concepts,
    options: q.options,
    answer: q.answer,
    solution_steps: steps,
    source_book: q.source_book,
  };
}

export function filterQuestions(
  questions: KbQuestion[],
  difficulty: string,
  questionType: string
): KbQuestion[] {
  return questions.filter((q) => {
    if (difficulty !== "MIXED" && q.difficulty && q.difficulty.toUpperCase() !== difficulty) {
      return false;
    }
    if (questionType !== "all" && q.question_type && q.question_type !== questionType) {
      return false;
    }
    return true;
  });
}

export function pickReferences(
  questions: KbQuestion[],
  count: number,
  pinnedIds?: string[]
): KbQuestion[] {
  const pinned = pinnedIds?.length
    ? questions.filter((q) => q.question_id && pinnedIds.includes(q.question_id))
    : [];

  const pool = questions.filter((q) => !pinned.some((p) => p.question_id === q.question_id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const need = Math.max(2, Math.min(4, count)) - pinned.length;
  return [...pinned.slice(0, 3), ...shuffled.slice(0, Math.max(0, need))];
}
