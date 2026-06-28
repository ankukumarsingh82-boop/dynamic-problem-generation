"use client";

import { useEffect, useState } from "react";
import { KbQuestionCard } from "@/components/kb-picker/KbQuestionCard";
import type { Difficulty, QuestionTypeFilter } from "@/generation/types";
import type { KbQuestion } from "@/lib/kb/client";
import { fromKbQuestion } from "@/lib/worksheet/normalize";

export function ReferenceQuestionList({
  documentId,
  chapterNumber,
  difficulty,
  questionType,
  pinnedIds,
  onTogglePin,
}: {
  documentId: string;
  chapterNumber: number;
  difficulty: Difficulty;
  questionType: QuestionTypeFilter;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}) {
  const [questions, setQuestions] = useState<KbQuestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      documentId,
      chapterNumber: String(chapterNumber),
      difficulty,
      questionType,
      limit: "50",
    });
    fetch(`/api/kb/questions?${qs}`)
      .then((r) => r.json())
      .then((d: { questions?: KbQuestion[] }) => setQuestions(d.questions ?? []))
      .finally(() => setLoading(false));
  }, [documentId, chapterNumber, difficulty, questionType]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Reference questions (from KB)</h2>
      <p className="mt-1 text-xs text-slate-500">
        Pin up to 3 exemplars across KB and uploaded file combined, or we pick 2–4 automatically on
        generate.
      </p>
      {loading && <p className="mt-3 text-sm text-slate-500">Loading references…</p>}
      {!loading && questions.length === 0 && (
        <p className="mt-3 text-sm text-amber-700">No tagged questions match these filters.</p>
      )}
      <ul className="mt-3 max-h-[32rem] space-y-3 overflow-y-auto">
        {questions.map((q, i) => {
          const id = q.question_id ?? `${q.question_number}-${q.page_number}-${i}`;
          const pinned = q.question_id ? pinnedIds.includes(q.question_id) : false;
          return (
            <li key={id}>
              <KbQuestionCard
                question={q}
                showDevCorrect={false}
                cartSnapshot={
                  q.question_id
                    ? fromKbQuestion(q, { documentId, chapterNumber })
                    : null
                }
                actions={
                  q.question_id ? (
                    <label className="flex items-center gap-1 text-xs font-medium text-brand">
                      <input
                        type="checkbox"
                        checked={pinned}
                        onChange={() => onTogglePin(q.question_id!)}
                      />
                      Pin
                    </label>
                  ) : undefined
                }
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
