"use client";

import Link from "next/link";
import type { Difficulty, QuestionTypeFilter, UploadedReference } from "@/generation/types";
import { BookSelect } from "@/components/generate/BookSelect";
import { ChapterSelect } from "@/components/generate/ChapterSelect";
import { CountInput } from "@/components/generate/CountInput";
import { DifficultyPicker } from "@/components/generate/DifficultyPicker";
import { GenerateButton } from "@/components/generate/GenerateButton";
import { GeneratedQuestionCard } from "@/components/generate/GeneratedQuestionCard";
import { MathDirectivePanel } from "@/components/generate/MathDirectivePanel";
import { MathRgdPanel } from "@/components/generate/MathRgdPanel";
import { QuestionTypeSelect } from "@/components/generate/QuestionTypeSelect";
import { ReferenceQuestionList } from "@/components/generate/ReferenceQuestionList";
import { ReferenceUpload } from "@/components/generate/ReferenceUpload";
import { UploadedReferenceList } from "@/components/generate/UploadedReferenceList";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { useGenerateQuestions } from "@/hooks/useGenerateQuestions";
import { useKbLibrary } from "@/hooks/useKbLibrary";
import { fromMathGeneratedQuestion } from "@/lib/worksheet/normalize";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";
import type { MathTeacherDirective } from "@/lib/math/directive/types";
import type { MathRgdConfig } from "@/lib/math/rgd/types";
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
  const [rgd, setRgd] = useState<MathRgdConfig>({
    enabled: false,
    minScore: 3,
    mutations: { target: true, world: true, constraint: false, representation: false },
  });
  const [directive, setDirective] = useState<MathTeacherDirective>({
    surfaceStyle: "compact",
  });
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
    if (booksLoading || !books.length) return;
    if (!documentId || !books.some((b) => b.document_id === documentId)) {
      setDocumentId(books[0].document_id);
      setChapterNumber(null);
    }
  }, [books, booksLoading, documentId]);

  useEffect(() => {
    if (booksLoading || !chapters.length) return;
    if (chapterNumber == null || !chapters.some((c) => c.chapter_number === chapterNumber)) {
      setChapterNumber(chapters[0].chapter_number);
    }
  }, [documentId, chapters, chapterNumber, booksLoading]);

  const hasUploadedRefs =
    uploadedReferences.length > 0 ||
    pinnedIds.some((id) => id.startsWith(UPLOAD_REFERENCE_PREFIX));

  const validDocumentId =
    documentId && books.some((b) => b.document_id === documentId)
      ? documentId
      : (books[0]?.document_id ?? "");

  const activeBook = books.find((b) => b.document_id === validDocumentId);
  const activeChapters = activeBook?.chapters ?? [];

  const validChapterNumber = (() => {
    if (
      chapterNumber != null &&
      activeChapters.some((c) => c.chapter_number === chapterNumber)
    ) {
      return chapterNumber;
    }
    if (activeChapters.length > 0) return activeChapters[0].chapter_number;
    if (hasUploadedRefs) return 1;
    return null;
  })();

  const selectedReferenceCount =
    pinnedIds.length > 0
      ? pinnedIds.length
      : uploadedReferences.length > 0
        ? uploadedReferences.length
        : 0;

  const canGenerate =
    count >= 1 &&
    (hasUploadedRefs ||
      (!booksLoading &&
        Boolean(validDocumentId) &&
        validChapterNumber != null &&
        activeChapters.length > 0));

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
    setPinnedIds((prev) => {
      const kbPins = prev.filter((id) => !id.startsWith(UPLOAD_REFERENCE_PREFIX));
      const keptUploadPins = prev.filter((id) => refs.some((r) => r.id === id));
      if (keptUploadPins.length) {
        return [...kbPins, ...keptUploadPins].slice(0, MAX_PINS);
      }
      const newUploadPins = refs.map((r) => r.id).slice(0, MAX_PINS - kbPins.length);
      return [...kbPins, ...newUploadPins].slice(0, MAX_PINS);
    });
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
          value={validDocumentId}
          onChange={(id) => {
            setDocumentId(id);
            setChapterNumber(null);
            setPinnedIds((prev) => prev.filter((pid) => pid.startsWith(UPLOAD_REFERENCE_PREFIX)));
          }}
        />
        <ChapterSelect
          chapters={activeChapters}
          loading={booksLoading}
          disabled={!validDocumentId}
          value={chapterNumber}
          onChange={(n) => {
            setChapterNumber(n);
            setPinnedIds((prev) => prev.filter((pid) => pid.startsWith(UPLOAD_REFERENCE_PREFIX)));
          }}
        />
        {!booksLoading && activeChapters.length === 0 && hasUploadedRefs && (
          <p className="text-xs text-violet-700">
            No KB chapter needed — generation will use your uploaded reference questions.
          </p>
        )}
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />
        <QuestionTypeSelect value={questionType} onChange={setQuestionType} />
      </section>

      <MathDirectivePanel directive={directive} onChange={setDirective} disabled={loading || booksLoading} />

      <MathRgdPanel rgd={rgd} onChange={setRgd} disabled={loading || booksLoading} />

      <ReferenceUpload
        disabled={loading}
        onExtracted={handleExtracted}
        onClear={clearUploads}
      />

      {documentId && validChapterNumber != null && activeChapters.length > 0 && (
        <ReferenceQuestionList
          documentId={validDocumentId}
          chapterNumber={validChapterNumber}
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

      {(pinnedIds.length > 0 || uploadedReferences.length > 0) && (
        <p className="text-center text-xs text-slate-500">
          {pinnedIds.length > 0 ? (
            <>
              <span className="font-medium text-brand">{pinnedIds.length}/{MAX_PINS}</span> reference
              {pinnedIds.length === 1 ? "" : "s"} pinned — generation uses{" "}
              <span className="font-medium">only pinned</span> exemplars.
            </>
          ) : (
            <>
              No pins — generation will auto-pick from{" "}
              <span className="font-medium">{uploadedReferences.length}</span> uploaded question
              {uploadedReferences.length === 1 ? "" : "s"}.
            </>
          )}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <CountInput
          value={count}
          onChange={setCount}
          selectedReferenceCount={selectedReferenceCount || undefined}
        />
        <GenerateButton
          disabled={!canGenerate}
          loading={loading}
          count={count}
          onClick={() => {
            if (!canGenerate) return;
            void generate({
              documentId: validDocumentId,
              chapterNumber: validChapterNumber ?? 1,
              difficulty,
              questionType,
              count,
              pinnedReferenceIds: pinnedIds.length ? pinnedIds : undefined,
              uploadedReferences: uploadedReferences.length ? uploadedReferences : undefined,
              rgd: rgd.enabled ? rgd : undefined,
              directive,
            });
          }}
        />
      </section>

      {!canGenerate && !loading && (
        <p className="text-center text-xs text-amber-700">
          {hasUploadedRefs
            ? null
            : booksLoading
              ? "Loading question library…"
              : booksError
                ? "Question library unavailable — upload a worksheet to generate from your own references."
                : !validDocumentId
                  ? "Select a book to load KB references, or upload a worksheet."
                  : activeChapters.length === 0
                    ? "This book has no chapters with questions — pick another book or upload a worksheet."
                    : validChapterNumber == null
                      ? "Select a chapter with KB questions, or upload a worksheet."
                      : null}
        </p>
      )}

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
              cartSnapshot={fromMathGeneratedQuestion(q, result.sessionId, i)}
            />
          ))}
        </section>
      )}
    </TeacherShell>
  );
}
