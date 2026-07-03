import {
  enrichQuestion,
  getQuestionTheory,
  getTheoryBlocks,
  listBooks,
  listQuestions,
  searchChunks,
  searchTheory,
  type KbQuestion,
} from "@/lib/kb/client";
import { embedQuery } from "@/lib/kb/embed";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";
import type {
  GenerationContext,
  KbQuestionEnriched,
  TeacherGenerateForm,
  TextbookChunk,
  TheoryBlock,
  BlueprintSlot,
} from "@/generation/types";

function truncate(text: string, max = 1000): string {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

function mapTheoryItems(items: unknown[]): TheoryBlock[] {
  return items.map((raw) => {
    const row = raw as Record<string, unknown>;
    return {
      theory_id: row.theory_id as string | undefined,
      block_type: row.block_type as string | undefined,
      body: (row.body ?? row.chunk_text) as string | undefined,
      chunk_text: row.chunk_text as string | undefined,
      page_number: row.page_number as number | undefined,
      chapter_name: row.chapter_name as string | undefined,
      source_book: row.source_book as string | undefined,
    };
  });
}

function mapChunkItems(items: unknown[]): TextbookChunk[] {
  return items.map((raw) => {
    const row = raw as Record<string, unknown>;
    return {
      chunk_id: row.chunk_id as string | undefined,
      chunk_text: (row.chunk_text ?? row.body) as string | undefined,
      page_number: row.page_number as number | undefined,
      chapter_name: row.chapter_name as string | undefined,
      source_book: row.source_book as string | undefined,
    };
  });
}

export async function buildGenerationContext(opts: {
  documentId: string;
  chapterNumber: number;
  form?: TeacherGenerateForm;
  slot?: BlueprintSlot;
  referenceQuestions?: KbQuestion[];
  queryHint?: string;
}): Promise<GenerationContext> {
  const { documentId, chapterNumber, form, slot, referenceQuestions } = opts;

  let books: Awaited<ReturnType<typeof listBooks>> = [];
  try {
    books = await listBooks();
  } catch {
    books = [];
  }
  const book = books.find((b) => b.document_id === documentId);
  const classLevel = String(book?.class_level ?? "class_08");
  const subject = book?.subject ?? "mathematics";

  let refs: KbQuestion[] =
    referenceQuestions ??
    (await listQuestions({ documentId, chapterNumber, limit: 50 }));

  const enrichedRefs = refs.map(enrichQuestion);

  const conceptQuery =
    opts.queryHint ??
    slot?.concept ??
    enrichedRefs.flatMap((r) => r.concepts ?? []).slice(0, 2).join(" ") ??
    `chapter ${chapterNumber} mathematics`;

  const embedding = await embedQuery(conceptQuery);

  const searchBase = {
    query: conceptQuery,
    document_id: documentId,
    class_level: classLevel,
    subject,
    chapter_number: chapterNumber,
    limit: 5,
    ...(embedding ? { query_embedding: embedding } : {}),
  };

  let theoryBlocks: TheoryBlock[] = [];
  try {
    const theoryRes = await searchTheory(searchBase);
    theoryBlocks = mapTheoryItems(theoryRes.items ?? []);
  } catch {
    theoryBlocks = [];
  }

  if (theoryBlocks.length < 2) {
    try {
      const blocksRes = await getTheoryBlocks(documentId, chapterNumber);
      theoryBlocks = [...theoryBlocks, ...mapTheoryItems(blocksRes.items ?? [])];
    } catch {
      // optional
    }
  }

  let textbookChunks: TextbookChunk[] = [];
  try {
    const chunkRes = await searchChunks(searchBase);
    textbookChunks = mapChunkItems(chunkRes.items ?? []);
  } catch {
    textbookChunks = [];
  }

  const linkedTheory: TheoryBlock[] = [];
  for (const ref of enrichedRefs.slice(0, 2)) {
    if (!ref.question_id || ref.question_id.startsWith(UPLOAD_REFERENCE_PREFIX)) continue;
    try {
      const lt = await getQuestionTheory(ref.question_id);
      linkedTheory.push(...mapTheoryItems(lt.items ?? []));
    } catch {
      // skip
    }
  }

  return {
    documentId,
    classLevel,
    subject,
    chapterNumber,
    chapterName: enrichedRefs[0]?.source_book,
    form,
    slot,
    referenceQuestions: enrichedRefs,
    theoryBlocks: theoryBlocks.slice(0, 5).map((b) => ({
      ...b,
      body: b.body ? truncate(b.body) : b.body,
      chunk_text: b.chunk_text ? truncate(b.chunk_text) : b.chunk_text,
    })),
    textbookChunks: textbookChunks.slice(0, 5).map((c) => ({
      ...c,
      chunk_text: c.chunk_text ? truncate(c.chunk_text) : c.chunk_text,
    })),
    linkedTheory: linkedTheory.slice(0, 3),
  };
}

export function extractKnowledgePoints(ctx: GenerationContext): string[] {
  const fromRefs = ctx.referenceQuestions.flatMap((r) => r.concepts ?? []);
  const unique = [...new Set(fromRefs.filter(Boolean))];
  if (unique.length) return unique;
  if (ctx.slot?.concept) return [ctx.slot.concept];
  return [`Chapter ${ctx.chapterNumber} topics`];
}
