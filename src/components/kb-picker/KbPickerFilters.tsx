"use client";

import { KbExerciseSelect, kbSelectClass } from "@/components/kb-picker/KbExerciseSelect";
import {
  KbPageRangeInputs,
  kbInputClass,
  type PageMode,
} from "@/components/kb-picker/KbPageRangeInputs";
import type { KbBook, KbChapter } from "@/lib/kb/client";
import { cn } from "@/lib/utils/cn";

export type PickerTabId = "exercise" | "page";

export function KbPickerFilters({
  tab,
  onTabChange,
  books,
  booksLoading,
  booksError,
  documentId,
  onDocumentIdChange,
  chapters,
  chaptersLoading,
  chaptersError,
  chapterNumber,
  onChapterNumberChange,
  exercises,
  exercisesLoading,
  exercise,
  onExerciseChange,
  questionFrom,
  onQuestionFromChange,
  questionTo,
  onQuestionToChange,
  pageMode,
  onPageModeChange,
  pageNumber,
  onPageNumberChange,
  pageFrom,
  onPageFromChange,
  pageTo,
  onPageToChange,
}: {
  tab: PickerTabId;
  onTabChange: (tab: PickerTabId) => void;
  books: KbBook[];
  booksLoading: boolean;
  booksError: string | null;
  documentId: string;
  onDocumentIdChange: (id: string) => void;
  chapters: KbChapter[];
  chaptersLoading: boolean;
  chaptersError: string | null;
  chapterNumber: string;
  onChapterNumberChange: (value: string) => void;
  exercises: { exercise: string; question_count: number }[];
  exercisesLoading: boolean;
  exercise: string;
  onExerciseChange: (value: string) => void;
  questionFrom: string;
  onQuestionFromChange: (value: string) => void;
  questionTo: string;
  onQuestionToChange: (value: string) => void;
  pageMode: PageMode;
  onPageModeChange: (mode: PageMode) => void;
  pageNumber: string;
  onPageNumberChange: (value: string) => void;
  pageFrom: string;
  onPageFromChange: (value: string) => void;
  pageTo: string;
  onPageToChange: (value: string) => void;
}) {
  const bookSelect = (
    <label className="block text-sm">
      <span className="mb-1 font-medium text-slate-700">Book</span>
      <select
        className={kbSelectClass}
        value={documentId}
        disabled={booksLoading}
        onChange={(e) => onDocumentIdChange(e.target.value)}
      >
        <option value="">{booksLoading ? "Loading books…" : "Select a book"}</option>
        {books.map((b) => (
          <option key={b.document_id} value={b.document_id}>
            {b.source_book} (class {b.class_level}, {b.page_count} pp.)
          </option>
        ))}
      </select>
      {booksError && <p className="mt-1 text-xs text-red-600">{booksError}</p>}
    </label>
  );

  return (
    <div className="space-y-6">
      <div className="flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
        {(
          [
            { id: "exercise" as const, label: "By exercise" },
            { id: "page" as const, label: "By page" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTabChange(t.id)}
            className={cn(
              "flex-1 rounded-lg px-4 py-2 text-sm font-medium transition",
              tab === t.id
                ? "bg-white text-brand shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {tab === "exercise" ? (
          <div className="space-y-4">
            {bookSelect}

            <label className="block text-sm">
              <span className="mb-1 font-medium text-slate-700">Chapter</span>
              <select
                className={kbSelectClass}
                value={chapterNumber}
                disabled={!documentId || chaptersLoading}
                onChange={(e) => onChapterNumberChange(e.target.value)}
              >
                <option value="">
                  {!documentId
                    ? "Select a book first"
                    : chaptersLoading
                      ? "Loading chapters…"
                      : "Select a chapter"}
                </option>
                {chapters.map((c) => (
                  <option key={c.chapter_number} value={String(c.chapter_number)}>
                    Chapter {c.chapter_number}
                    {c.chapter_name ? `: ${c.chapter_name}` : ""} ({c.question_count} questions)
                  </option>
                ))}
              </select>
              {chaptersError && (
                <p
                  className={cn(
                    "mt-1 text-xs",
                    chaptersError.startsWith("No chapters") ? "text-amber-700" : "text-red-600"
                  )}
                >
                  {chaptersError}
                </p>
              )}
            </label>

            <KbExerciseSelect
              exercises={exercises}
              value={exercise}
              onChange={onExerciseChange}
              disabled={!documentId}
              loading={exercisesLoading}
              chapterSelected={Boolean(chapterNumber)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 font-medium text-slate-700">Question from (optional)</span>
                <input
                  type="number"
                  min={1}
                  className={kbInputClass}
                  value={questionFrom}
                  onChange={(e) => onQuestionFromChange(e.target.value)}
                  placeholder="e.g. 1"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 font-medium text-slate-700">Question to (optional)</span>
                <input
                  type="number"
                  min={1}
                  className={kbInputClass}
                  value={questionTo}
                  onChange={(e) => onQuestionToChange(e.target.value)}
                  placeholder="e.g. 5"
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {bookSelect}
            <KbPageRangeInputs
              pageMode={pageMode}
              onPageModeChange={onPageModeChange}
              pageNumber={pageNumber}
              onPageNumberChange={onPageNumberChange}
              pageFrom={pageFrom}
              onPageFromChange={onPageFromChange}
              pageTo={pageTo}
              onPageToChange={onPageToChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
