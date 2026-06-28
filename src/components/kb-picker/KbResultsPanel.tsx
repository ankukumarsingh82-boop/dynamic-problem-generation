import { KbQuestionCard } from "@/components/kb-picker/KbQuestionCard";
import type { KbQuestion } from "@/lib/kb/client";

export function KbResultsPanel({
  loading,
  error,
  questions,
  renderQuestion,
  renderActions,
}: {
  loading: boolean;
  error: string | null;
  questions: KbQuestion[];
  renderQuestion?: (question: KbQuestion) => React.ReactNode;
  /** @deprecated use renderQuestion */
  renderActions?: (question: KbQuestion) => React.ReactNode;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        Loading questions…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-400">
        No questions found for this selection.
      </p>
    );
  }

  return (
    <div className="max-h-[32rem] space-y-3 overflow-y-auto pr-1">
      <p className="text-xs font-medium text-slate-500">{questions.length} question(s)</p>
      {questions.map((q, i) =>
        renderQuestion ? (
          <div key={`${q.question_number}-${q.page_number}-${i}`}>{renderQuestion(q)}</div>
        ) : (
          <KbQuestionCard
            key={`${q.question_number}-${q.page_number}-${i}`}
            question={q}
            actions={renderActions?.(q)}
          />
        )
      )}
    </div>
  );
}
