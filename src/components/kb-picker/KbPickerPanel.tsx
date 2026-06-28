"use client";

import { KbPickerFilters } from "@/components/kb-picker/KbPickerFilters";
import { KbResultsPanel } from "@/components/kb-picker/KbResultsPanel";
import { KbQuestionCard } from "@/components/kb-picker/KbQuestionCard";
import { useKbPicker } from "@/hooks/useKbPicker";
import type { KbQuestion } from "@/lib/kb/client";

export function KbPickerPanel({
  renderQuestionCard,
  renderQuestionActions,
}: {
  renderQuestionCard?: (
    question: KbQuestion,
    ctx: { documentId: string; chapterNumber: string }
  ) => React.ReactNode;
  /** @deprecated use renderQuestionCard */
  renderQuestionActions?: (
    question: KbQuestion,
    ctx: { documentId: string; chapterNumber: string }
  ) => React.ReactNode;
}) {
  const picker = useKbPicker();

  return (
    <div className="space-y-6">
      <KbPickerFilters
        tab={picker.tab}
        onTabChange={picker.handleTabChange}
        books={picker.books}
        booksLoading={picker.booksLoading}
        booksError={picker.booksError}
        documentId={picker.documentId}
        onDocumentIdChange={picker.setDocumentId}
        chapters={picker.chapters}
        chaptersLoading={picker.chaptersLoading}
        chaptersError={picker.chaptersError}
        chapterNumber={picker.chapterNumber}
        onChapterNumberChange={picker.setChapterNumber}
        exercises={picker.exercises}
        exercisesLoading={picker.exercisesLoading}
        exercise={picker.exercise}
        onExerciseChange={picker.setExercise}
        questionFrom={picker.questionFrom}
        onQuestionFromChange={picker.setQuestionFrom}
        questionTo={picker.questionTo}
        onQuestionToChange={picker.setQuestionTo}
        pageMode={picker.pageMode}
        onPageModeChange={picker.setPageMode}
        pageNumber={picker.pageNumber}
        onPageNumberChange={picker.setPageNumber}
        pageFrom={picker.pageFrom}
        onPageFromChange={picker.setPageFrom}
        pageTo={picker.pageTo}
        onPageToChange={picker.setPageTo}
      />

      <button
        type="button"
        onClick={() => void picker.loadQuestions()}
        disabled={picker.questionsLoading || !picker.documentId}
        className="w-full rounded-full bg-brand py-3.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-60"
      >
        {picker.questionsLoading ? "Loading…" : "Load questions"}
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">Results</h2>
        <KbResultsPanel
          loading={picker.questionsLoading}
          error={picker.questionsError}
          questions={picker.questions}
          renderQuestion={(q) =>
            renderQuestionCard?.(q, {
              documentId: picker.documentId,
              chapterNumber: picker.chapterNumber,
            }) ?? (
              <KbQuestionCard
                question={q}
                actions={renderQuestionActions?.(q, {
                  documentId: picker.documentId,
                  chapterNumber: picker.chapterNumber,
                })}
              />
            )
          }
        />
      </div>
    </div>
  );
}
