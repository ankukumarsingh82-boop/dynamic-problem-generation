import { getKbPool } from "@/lib/kb/db-pool";
import { activeQuestionFilter, mapQuestionRow } from "@/lib/kb/db-mapper";
import type {
  KbBook,
  KbBookWithChapters,
  KbChapter,
  KbExercise,
  KbQuestion,
  ListQuestionsParams,
  SearchQuestionsParams,
} from "@/lib/kb/client";
import { KbApiError } from "@/lib/kb/kb-errors";

function dbError(err: unknown): never {
  const message = err instanceof Error ? err.message : "Database query failed";
  throw new KbApiError(500, message);
}

async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  try {
    const { rows } = await getKbPool().query<T>(sql, params);
    return rows;
  } catch (err) {
    dbError(err);
  }
}

export async function dbBookDocumentExists(documentId: string): Promise<boolean> {
  const rows = await query<{ exists: boolean }>(
    `SELECT EXISTS(SELECT 1 FROM documents WHERE id = $1::uuid) AS exists`,
    [documentId]
  );
  return Boolean(rows[0]?.exists);
}

export async function dbListBooks(options?: { verifiedOnly?: boolean }): Promise<KbBook[]> {
  const rows = await query<{
    document_id: string;
    source_book: string;
    class_level: string;
    subject: string;
    page_count: string;
  }>(
    `SELECT
       q.document_id::text AS document_id,
       COALESCE(MAX(q.source_book), MAX(d.source_name), 'Unknown') AS source_book,
       COALESCE(MAX(q.class_level), 'class_08') AS class_level,
       COALESCE(MAX(q.subject), 'mathematics') AS subject,
       COALESCE(MAX(bp.max_page), MAX(q.page_number), 0)::int AS page_count
     FROM questions q
     LEFT JOIN documents d ON d.id = q.document_id
     LEFT JOIN (
       SELECT document_id, MAX(page_number)::int AS max_page
       FROM book_pages
       GROUP BY document_id
     ) bp ON bp.document_id = q.document_id
     WHERE ${activeQuestionFilter("q")}
       AND q.source_book IS NOT NULL
     GROUP BY q.document_id
     ORDER BY source_book`
  );

  const books: KbBook[] = rows.map((r) => ({
    document_id: r.document_id,
    source_book: r.source_book,
    class_level: r.class_level,
    subject: r.subject,
    page_count: Number(r.page_count) || 0,
  }));

  if (options?.verifiedOnly === false) return books;

  const checks = await Promise.all(
    books.map(async (book) => ((await dbBookDocumentExists(book.document_id)) ? book : null))
  );
  return checks.filter((b): b is KbBook => b !== null);
}

export async function dbListChapters(
  documentId: string,
  options?: { includeEmpty?: boolean }
): Promise<KbChapter[]> {
  const rows = await query<{
    chapter_number: number;
    chapter_name: string | null;
    question_count: string;
  }>(
    `SELECT
       q.chapter_number,
       MAX(q.chapter_name) AS chapter_name,
       COUNT(*)::int AS question_count
     FROM questions q
     WHERE q.document_id = $1::uuid
       AND ${activeQuestionFilter("q")}
       AND q.chapter_number IS NOT NULL
     GROUP BY q.chapter_number
     ORDER BY q.chapter_number`,
    [documentId]
  );

  const chapters = rows.map((r) => ({
    chapter_number: Number(r.chapter_number),
    chapter_name: r.chapter_name ?? undefined,
    question_count: Number(r.question_count) || 0,
  }));

  if (options?.includeEmpty) return chapters;
  return chapters.filter((c) => c.question_count > 0);
}

export async function dbListExercises(
  documentId: string,
  chapterNumber: number
): Promise<KbExercise[]> {
  const rows = await query<{ exercise: string; question_count: string }>(
    `SELECT q.exercise, COUNT(*)::int AS question_count
     FROM questions q
     WHERE q.document_id = $1::uuid
       AND q.chapter_number = $2
       AND ${activeQuestionFilter("q")}
       AND q.exercise IS NOT NULL AND q.exercise <> ''
     GROUP BY q.exercise
     ORDER BY q.exercise`,
    [documentId, chapterNumber]
  );

  return rows.map((r) => ({
    exercise: r.exercise,
    question_count: Number(r.question_count) || 0,
  }));
}

export async function dbListBooksWithChapters(): Promise<KbBookWithChapters[]> {
  const books = await dbListBooks();
  const enriched = await Promise.all(
    books.map(async (book) => {
      try {
        const chapters = await dbListChapters(book.document_id);
        return chapters.length ? { ...book, chapters } : null;
      } catch {
        return null;
      }
    })
  );
  return enriched.filter((b): b is KbBookWithChapters => b !== null);
}

export async function dbListQuestions(params: ListQuestionsParams): Promise<KbQuestion[]> {
  const conditions = ["q.document_id = $1::uuid", activeQuestionFilter("q")];
  const values: unknown[] = [params.documentId];
  let idx = 2;

  const add = (cond: string, val: unknown) => {
    conditions.push(cond.replace("$N", `$${idx}`));
    values.push(val);
    idx++;
  };

  if (params.chapterNumber != null) add("q.chapter_number = $N", params.chapterNumber);
  if (params.exercise) add("q.exercise = $N", params.exercise);
  if (params.pageNumber != null) add("q.page_number = $N", params.pageNumber);
  if (params.pageFrom != null) add("q.page_number >= $N", params.pageFrom);
  if (params.pageTo != null) add("q.page_number <= $N", params.pageTo);
  if (params.questionFrom != null) {
    add("NULLIF(regexp_replace(q.question_number, '[^0-9].*', ''), '')::int >= $N", params.questionFrom);
  }
  if (params.questionTo != null) {
    add("NULLIF(regexp_replace(q.question_number, '[^0-9].*', ''), '')::int <= $N", params.questionTo);
  }

  const limit = params.limit ?? 100;
  const offset = params.offset ?? 0;

  const sql = `
    SELECT q.*
    FROM questions q
    WHERE ${conditions.join(" AND ")}
    ORDER BY q.page_number, q.question_number
    LIMIT $${idx} OFFSET $${idx + 1}`;
  values.push(limit, offset);

  const rows = await query<Record<string, unknown>>(sql, values);
  return rows.map(mapQuestionRow);
}

export async function dbGetQuestion(questionId: string): Promise<KbQuestion> {
  const rows = await query<Record<string, unknown>>(
    `SELECT q.* FROM questions q WHERE q.id = $1::uuid LIMIT 1`,
    [questionId]
  );
  if (!rows[0]) throw new KbApiError(404, `Question not found: ${questionId}`);
  return mapQuestionRow(rows[0]);
}

export async function dbSearchQuestions(
  body: SearchQuestionsParams
): Promise<{ items: KbQuestion[] }> {
  const conditions = [activeQuestionFilter("q")];
  const values: unknown[] = [];
  let idx = 1;

  const add = (cond: string, val: unknown) => {
    conditions.push(cond.replace("$N", `$${idx}`));
    values.push(val);
    idx++;
  };

  if (body.query?.trim()) {
    add(
      `(q.body ILIKE $N OR q.chapter_name ILIKE $N OR q.source_book ILIKE $N OR q.concepts::text ILIKE $N)`,
      `%${body.query.trim()}%`
    );
  }
  if (body.document_id) add("q.document_id = $N::uuid", body.document_id);
  if (body.class_level) add("q.class_level = $N", body.class_level);
  if (body.subject) add("q.subject = $N", body.subject);
  if (body.chapter_number != null) add("q.chapter_number = $N", body.chapter_number);
  if (body.difficulty) add("UPPER(q.difficulty) = $N", body.difficulty.toUpperCase());

  const limit = Math.min(body.limit ?? 50, 50);
  const sql = `
    SELECT q.*
    FROM questions q
    WHERE ${conditions.join(" AND ")}
    ORDER BY q.page_number, q.question_number
    LIMIT $${idx}`;
  values.push(limit);

  const rows = await query<Record<string, unknown>>(sql, values);
  return { items: rows.map(mapQuestionRow) };
}

export async function dbGetQuestionTheory(
  questionId: string
): Promise<{ items: Record<string, unknown>[] }> {
  const rows = await query<Record<string, unknown>>(
    `SELECT
       tb.id,
       tb.page_number,
       tb.chapter_name,
       tb.chapter_number,
       tb.section_number,
       tb.block_type,
       tb.title,
       tb.body,
       l.link_type,
       l.relevance_score
     FROM question_theory_links l
     JOIN curriculum_theory_blocks tb ON tb.id = l.theory_block_id
     WHERE l.question_id = $1::uuid
     ORDER BY l.relevance_score DESC NULLS LAST, tb.page_number`,
    [questionId]
  );
  return { items: rows };
}

export async function dbSearchTheory(
  body: Record<string, unknown>
): Promise<{ items: Record<string, unknown>[] }> {
  const conditions: string[] = ["1=1"];
  const values: unknown[] = [];
  let idx = 1;

  const add = (cond: string, val: unknown) => {
    conditions.push(cond.replace("$N", `$${idx}`));
    values.push(val);
    idx++;
  };

  const queryText = String(body.query ?? "").trim();
  if (queryText) add("(tb.body ILIKE $N OR tb.title ILIKE $N)", `%${queryText}%`);
  if (body.document_id) add("tb.document_id = $N::uuid", body.document_id);
  if (body.class_level) add("tb.class_level = $N", body.class_level);
  if (body.subject) add("tb.subject = $N", body.subject);
  if (body.chapter_number != null) add("tb.chapter_number = $N", body.chapter_number);

  const limit = Math.min(Number(body.limit ?? 5), 50);
  const sql = `
    SELECT tb.*
    FROM curriculum_theory_blocks tb
    WHERE ${conditions.join(" AND ")}
    ORDER BY tb.page_number
    LIMIT $${idx}`;
  values.push(limit);

  const rows = await query<Record<string, unknown>>(sql, values);
  return { items: rows };
}

export async function dbSearchChunks(
  body: Record<string, unknown>
): Promise<{ items: Record<string, unknown>[] }> {
  const conditions: string[] = ["1=1"];
  const values: unknown[] = [];
  let idx = 1;

  const add = (cond: string, val: unknown) => {
    conditions.push(cond.replace("$N", `$${idx}`));
    values.push(val);
    idx++;
  };

  const queryText = String(body.query ?? "").trim();
  if (queryText) add("c.chunk_text ILIKE $N", `%${queryText}%`);
  if (body.class_level) add("c.class_level = $N", body.class_level);
  if (body.subject) add("c.subject = $N", body.subject);

  const limit = Math.min(Number(body.limit ?? 5), 50);
  const sql = `
    SELECT
      c.id AS chunk_id,
      c.chunk_text,
      c.page_number,
      c.source_book,
      c.class_level,
      c.subject
    FROM book_chunks c
    WHERE ${conditions.join(" AND ")}
    ORDER BY c.page_number, c.chunk_index
    LIMIT $${idx}`;
  values.push(limit);

  const rows = await query<Record<string, unknown>>(sql, values);
  return { items: rows };
}

export async function dbGetTheoryBlocks(
  documentId: string,
  chapterNumber: number
): Promise<{ items: Record<string, unknown>[] }> {
  const rows = await query<Record<string, unknown>>(
    `SELECT tb.*
     FROM curriculum_theory_blocks tb
     WHERE tb.document_id = $1::uuid AND tb.chapter_number = $2
     ORDER BY tb.page_number, tb.section_number`,
    [documentId, chapterNumber]
  );
  return { items: rows };
}
