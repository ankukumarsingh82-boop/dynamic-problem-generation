"use client";

import Link from "next/link";
import type { Difficulty, QuestionTypeFilter, UploadedReference } from "@/generation/types";
import { BookSelect } from "@/components/generate/BookSelect";
import { ChapterSelect } from "@/components/generate/ChapterSelect";
import { CountInput } from "@/components/generate/CountInput";
import { DifficultyPicker } from "@/components/generate/DifficultyPicker";
import { GenerateButton } from "@/components/generate/GenerateButton";
import { GeneratedQuestionCard } from "@/components/generate/GeneratedQuestionCard";
import { QuestionTypeSelect } from "@/components/generate/QuestionTypeSelect";
import { ReferenceQuestionList } from "@/components/generate/ReferenceQuestionList";
import { ReferenceUpload } from "@/components/generate/ReferenceUpload";
import { UploadedReferenceList } from "@/components/generate/UploadedReferenceList";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { useGenerateQuestions } from "@/hooks/useGenerateQuestions";
import { useKbLibrary } from "@/hooks/useKbLibrary";
import { fromGeneratedDraft } from "@/lib/worksheet/normalize";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";
import { useEffect, useRef, useState } from "react";

const MAX_PINS = 3;

export default function TeacherGeneratePage() {
  const { books, loading: booksLoading, error: booksError } = useKbLibrary();
  const [documentId, setDocumentId] = useState("");
  const [chapterNumber, setChapterNumber] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [questionType, setQuestionType] = useState<QuestionTypeFilter>("all");
  const [count, setCount] = useState(5);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [uploadedReferences, setUploadedReferences] = useState<UploadedReference[]>([]);
  const urlParamsApplied = useRef(false);

  const { generate, loading, error, result } = useGenerateQuestions();

  const selectedBook = books.find((b) => b.document_id === documentId);
  const chapters = selectedBook?.chapters ?? [];

  useEffect(() => {
    if (urlParamsApplied.current) return;
    const params = new URLSearchParams(window.location.search);
    const urlDoc = params.get("documentId");
    const urlChapter = params.get("chapterNumber");
    const urlPin = params.get("pin");
    if (urlDoc || urlChapter || urlPin) {
      urlParamsApplied.current = true;
      if (urlDoc) setDocumentId(urlDoc);
      if (urlChapter) {
        const n = parseInt(urlChapter, 10);
        if (!Number.isNaN(n)) setChapterNumber(n);
      }
      if (urlPin) {
        setPinnedIds((prev) =>
          prev.includes(urlPin) ? prev : [...prev, urlPin].slice(0, MAX_PINS)
        );
      }
    }
  }, []);

  useEffect(() => {
    if (books.length && !documentId && !urlParamsApplied.current) {
      setDocumentId(books[0].document_id);
    }
  }, [books, documentId]);

  useEffect(() => {
    if (!chapters.length) {
      setChapterNumber(null);
      return;
    }
    if (chapterNumber == null || !chapters.some((c) => c.chapter_number === chapterNumber)) {
      setChapterNumber(chapters[0].chapter_number);
    }
  }, [documentId, chapters, chapterNumber]);

  const canGenerate = Boolean(documentId && chapterNumber != null && count >= 1);

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < MAX_PINS ? [...prev, id] : prev
    );
  };

  const clearUploads = () => {
    setUploadedReferences([]);
    setPinnedIds((prev) => prev.filter((id) => !id.startsWith(UPLOAD_REFERENCE_PREFIX)));
  };

  const handleExtracted = (refs: UploadedReference[]) => {
    setUploadedReferences(refs);
    setPinnedIds((prev) => prev.filter((id) => refs.some((r) => r.id === id)));
  };

  return (
    <TeacherShell
      title="Generate Questions"
      subtitle="Select book, chapter, and filters — generate from KB exemplars and/or your uploaded worksheet."
      headerExtra={
        <p className="mt-2 text-sm">
          <Link href="/teacher/kb-picker" className="text-brand hover:underline">
            Browse full question bank → KB Picker
          </Link>
        </p>
      }
    >
      {booksError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {booksError}
        </div>
      )}

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <BookSelect
          books={books}
          loading={booksLoading}
          value={documentId}
          onChange={(id) => {
            setDocumentId(id);
            setChapterNumber(null);
            setPinnedIds((prev) => prev.filter((pid) => pid.startsWith(UPLOAD_REFERENCE_PREFIX)));
          }}
        />
        <ChapterSelect
          chapters={chapters}
          loading={booksLoading}
          disabled={!documentId}
          value={chapterNumber}
          onChange={(n) => {
            setChapterNumber(n);
            setPinnedIds((prev) => prev.filter((pid) => pid.startsWith(UPLOAD_REFERENCE_PREFIX)));
          }}
        />
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />
        <QuestionTypeSelect value={questionType} onChange={setQuestionType} />
        <CountInput value={count} onChange={setCount} />
      </section>

      <ReferenceUpload
        disabled={booksLoading}
        onExtracted={handleExtracted}
        onClear={clearUploads}
      />

      {documentId && chapterNumber != null && (
        <ReferenceQuestionList
          documentId={documentId}
          chapterNumber={chapterNumber}
          difficulty={difficulty}
          questionType={questionType}
          pinnedIds={pinnedIds}
          onTogglePin={togglePin}
        />
      )}

      <UploadedReferenceList
        references={uploadedReferences}
        pinnedIds={pinnedIds}
        onTogglePin={togglePin}
      />

      {pinnedIds.length > 0 && (
        <p className="text-center text-xs text-slate-500">
          {pinnedIds.length}/{MAX_PINS} reference(s) pinned (KB + upload combined)
        </p>
      )}

      <GenerateButton
        disabled={!canGenerate}
        loading={loading}
        onClick={() => {
          if (!canGenerate || chapterNumber == null) return;
          void generate({
            documentId,
            chapterNumber,
            difficulty,
            questionType,
            count,
            pinnedReferenceIds: pinnedIds.length ? pinnedIds : undefined,
            uploadedReferences: uploadedReferences.length ? uploadedReferences : undefined,
          });
        }}
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Generated ({result.generated.length}/{count})
            </h2>
            <span className="text-xs text-slate-500">
              {result.elapsedMs}ms · session {result.sessionId.slice(0, 8)}
            </span>
          </div>
          {result.generated.map((q, i) => (
            <GeneratedQuestionCard
              key={i}
              index={i + 1}
              question={q}
              references={result.referencesUsed}
              cartSnapshot={fromGeneratedDraft(q, result.sessionId, i)}
            />
          ))}
          {result.failedCount > 0 && (
            <p className="text-sm text-amber-700">
              {result.failedCount} generation attempt(s) did not produce a valid question.
            </p>
          )}
          {result.generated.length === 0 && result.lastError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {result.lastError}
            </div>
          )}
        </section>
      )}
    </TeacherShell>
  );
}
